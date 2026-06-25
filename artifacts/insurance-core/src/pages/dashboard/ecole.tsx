import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { useAuth } from "@/hooks/use-auth";
import { apiGet, apiPost, apiDelete } from "@/hooks/use-api";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import {
  School, BookOpen, Users, Clock, CheckCircle2, Plus, Trash2,
  Mail, Phone, Award, BarChart3, History, AlertCircle, MessageSquare
} from "lucide-react";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { MessagingPanel } from "@/components/messaging-panel";

interface Formation { id: number; titre: string; diplome: string; duree: string; niveau: string; places?: number; prix?: string; }
interface Enrollment { id: number; formationId: number; userName: string; userEmail: string; telephone?: string; motivation?: string; statut: string; createdAt: string; }
interface HistoryItem { type: string; description: string; date: string; }

export default function EcoleDashboard() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [formations, setFormations] = useState<Formation[]>([]);
  const [enrollments, setEnrollments] = useState<Enrollment[]>([]);
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [messagingOpen, setMessagingOpen] = useState(false);
  const [form, setForm] = useState({ titre: "", description: "", diplome: "BTS", duree: "", etablissement: "", niveau: "", prix: "", places: "" });

  useEffect(() => {
    if (!user) return;
    Promise.all([
      apiGet<Formation[]>(`/formations?schoolUserId=${user.id}`),
      apiGet<Enrollment[]>("/formations/mes-inscriptions").catch(() => []),
    ]).then(([forms, enrolls]) => {
      setFormations(forms);
      const hist: HistoryItem[] = [];
      forms.forEach(f => hist.push({ type: "formation", description: `Formation créée : ${f.titre}`, date: new Date().toISOString() }));
      setHistory(hist.slice(0, 20));
    }).catch(() => {}).finally(() => setLoading(false));
    // load enrollments per formation
    apiGet<Enrollment[]>(`/formations?schoolUserId=${user.id}`).then(async (forms) => {
      const allEnrolls: Enrollment[] = [];
      for (const f of forms) {
        try {
          const enrolls = await apiGet<Enrollment[]>(`/formations/${f.id}/inscriptions`);
          allEnrolls.push(...enrolls.map(e => ({ ...e, formationId: f.id })));
        } catch {}
      }
      setEnrollments(allEnrolls);
    }).catch(() => {});
  }, [user]);

  async function createFormation() {
    if (!form.titre || !form.duree || !form.niveau) {
      toast({ variant: "destructive", title: "Champs requis manquants" }); return;
    }
    try {
      const f = await apiPost<Formation>("/formations", {
        ...form,
        etablissement: form.etablissement || user?.organisation || user?.name || "",
        debouches: [], programme: [],
        places: form.places ? parseInt(form.places) : null,
      });
      setFormations(prev => [f, ...prev]);
      setDialogOpen(false);
      setForm({ titre: "", description: "", diplome: "BTS", duree: "", etablissement: "", niveau: "", prix: "", places: "" });
      setHistory(prev => [{ type: "formation", description: `Formation créée : ${f.titre}`, date: new Date().toISOString() }, ...prev]);
      toast({ title: "Formation créée avec succès !" });
    } catch (e: any) { toast({ variant: "destructive", title: "Erreur", description: e.message }); }
  }

  async function deleteFormation(id: number, titre: string) {
    try {
      await apiDelete(`/formations/${id}`);
      setFormations(prev => prev.filter(f => f.id !== id));
      setEnrollments(prev => prev.filter(e => e.formationId !== id));
      setHistory(prev => [{ type: "suppression", description: `Formation supprimée : ${titre}`, date: new Date().toISOString() }, ...prev]);
      toast({ title: "Formation supprimée" });
    } catch (e: any) { toast({ variant: "destructive", title: "Erreur", description: e.message }); }
  }

  async function deleteEnrollment(formationId: number, enrollId: number, name: string) {
    try {
      await apiDelete(`/formations/${formationId}/inscriptions/${enrollId}`);
      setEnrollments(prev => prev.filter(e => e.id !== enrollId));
      setHistory(prev => [{ type: "desinscription", description: `Inscription supprimée : ${name}`, date: new Date().toISOString() }, ...prev]);
      toast({ title: "Inscription supprimée" });
    } catch (e: any) { toast({ variant: "destructive", title: "Erreur", description: e.message }); }
  }

  return (
    <div className="space-y-8">
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="flex items-end justify-between flex-wrap gap-4">
        <div className="flex items-center gap-3">
          <div className="bg-teal-100 p-2.5 rounded-xl"><School className="w-6 h-6 text-teal-600" /></div>
          <div>
            <h1 className="text-3xl font-bold">Espace École</h1>
            <p className="text-muted-foreground">{user?.organisation || user?.name}</p>
          </div>
        </div>
        <div className="flex gap-2 flex-wrap">
          <Button variant="secondary" size="sm" onClick={() => setMessagingOpen(true)}>
            <MessageSquare className="w-4 h-4 mr-1" />Messages
          </Button>
          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogTrigger asChild><Button disabled={!user?.isApproved}><Plus className="w-4 h-4 mr-2" />Ajouter une formation</Button></DialogTrigger>
          <DialogContent className="max-w-lg max-h-[85vh] overflow-y-auto">
            <DialogHeader><DialogTitle>Créer une formation</DialogTitle></DialogHeader>
            <div className="space-y-3 mt-2">
              <Input placeholder="Titre de la formation *" value={form.titre} onChange={e => setForm({...form, titre: e.target.value})} />
              <Textarea placeholder="Description *" rows={3} value={form.description} onChange={e => setForm({...form, description: e.target.value})} />
              <div className="grid grid-cols-2 gap-3">
                <select className="border border-border rounded-lg px-3 py-2 text-sm bg-background" value={form.diplome} onChange={e => setForm({...form, diplome: e.target.value})}>
                  {["BTS", "BTS+", "Licence", "Master", "Doctorat", "Certificat", "Diplôme"].map(d => <option key={d}>{d}</option>)}
                </select>
                <select className="border border-border rounded-lg px-3 py-2 text-sm bg-background" value={form.niveau} onChange={e => setForm({...form, niveau: e.target.value})}>
                  {["Débutant", "Intermédiaire", "Avancé", "Bac+2", "Bac+3", "Bac+5"].map(n => <option key={n}>{n}</option>)}
                </select>
              </div>
              <Input placeholder="Durée (ex: 2 ans, 6 mois) *" value={form.duree} onChange={e => setForm({...form, duree: e.target.value})} />
              <div className="grid grid-cols-2 gap-3">
                <Input placeholder="Prix (FCFA)" value={form.prix} onChange={e => setForm({...form, prix: e.target.value})} />
                <Input placeholder="Nombre de places" type="number" value={form.places} onChange={e => setForm({...form, places: e.target.value})} />
              </div>
              <Button className="w-full" onClick={createFormation}>Créer la formation</Button>
            </div>
          </DialogContent>
        </Dialog>
      </motion.div>

      {!user?.isApproved && (
        <Card className="border-amber-200 bg-amber-50/30">
          <CardContent className="p-5 flex items-center gap-4">
            <AlertCircle className="w-8 h-8 text-amber-500 shrink-0" />
            <div>
              <p className="font-bold">Validation en attente</p>
              <p className="text-sm text-muted-foreground">Votre établissement est en cours de vérification. Vous pourrez créer des formations après approbation.</p>
            </div>
          </CardContent>
        </Card>
      )}

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: "Formations", value: formations.length, icon: BookOpen, color: "text-teal-600" },
          { label: "Inscrits", value: enrollments.length, icon: Users, color: "text-blue-600" },
          { label: "En attente", value: enrollments.filter(e => e.statut === "en_attente").length, icon: Clock, color: "text-amber-600" },
          { label: "Approuvés", value: enrollments.filter(e => e.statut === "approuve").length, icon: CheckCircle2, color: "text-green-600" },
        ].map((s, i) => (
          <motion.div key={s.label} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.07 }}>
            <Card><CardContent className="p-5 flex items-center gap-3">
              <s.icon className={`w-6 h-6 ${s.color}`} />
              <div><p className="text-2xl font-bold">{s.value}</p><p className="text-xs text-muted-foreground">{s.label}</p></div>
            </CardContent></Card>
          </motion.div>
        ))}
      </div>

      <Tabs defaultValue="formations">
        <TabsList>
          <TabsTrigger value="formations">Mes Formations ({formations.length})</TabsTrigger>
          <TabsTrigger value="inscrits">Inscrits ({enrollments.length})</TabsTrigger>
          <TabsTrigger value="historique">Historique</TabsTrigger>
        </TabsList>

        <TabsContent value="formations" className="mt-6">
          {loading ? (
            <div className="space-y-3">{[1,2,3].map(i => <div key={i} className="h-16 bg-muted animate-pulse rounded-xl" />)}</div>
          ) : formations.length === 0 ? (
            <div className="text-center py-12 bg-muted/20 rounded-2xl text-muted-foreground">
              <BookOpen className="w-10 h-10 mx-auto mb-3 opacity-40" />
              <p>Aucune formation créée. Cliquez sur "Ajouter une formation" pour commencer.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {formations.map(f => (
                <div key={f.id} className="bg-card border border-border rounded-xl p-4 flex items-center justify-between gap-4">
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold">{f.titre}</p>
                    <div className="flex items-center gap-2 mt-1 text-xs text-muted-foreground flex-wrap">
                      <Badge variant="outline" className="text-xs">{f.diplome}</Badge>
                      <span>{f.duree}</span>
                      <span>Niveau: {f.niveau}</span>
                      {f.prix && <span>{f.prix} FCFA</span>}
                      {f.places && <span>{f.places} places</span>}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 text-xs text-muted-foreground shrink-0">
                    <Users className="w-3.5 h-3.5" />
                    {enrollments.filter(e => e.formationId === f.id).length} inscrits
                    <ConfirmDialog
                      title="Supprimer cette formation ?"
                      description={`La formation "${f.titre}" et toutes ses inscriptions seront définitivement supprimées.`}
                      onConfirm={() => deleteFormation(f.id, f.titre)}
                    >
                      <Button size="sm" variant="ghost" className="text-destructive h-7 w-7 p-0"><Trash2 className="w-3.5 h-3.5" /></Button>
                    </ConfirmDialog>
                  </div>
                </div>
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="inscrits" className="mt-6">
          {enrollments.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">
              <Users className="w-10 h-10 mx-auto mb-3 opacity-40" />
              <p>Aucun inscrit pour le moment.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {enrollments.map(e => {
                const formation = formations.find(f => f.id === e.formationId);
                return (
                  <div key={e.id} className="bg-card border border-border rounded-xl p-4">
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1 flex-wrap">
                          <p className="font-semibold">{e.userName}</p>
                          <Badge variant={e.statut === "approuve" ? "default" : "secondary"} className="text-xs">{e.statut}</Badge>
                        </div>
                        {formation && <p className="text-sm text-primary mb-1">{formation.titre}</p>}
                        <div className="flex items-center gap-3 text-xs text-muted-foreground flex-wrap">
                          <span className="flex items-center gap-1"><Mail className="w-3 h-3" />{e.userEmail}</span>
                          {e.telephone && <span className="flex items-center gap-1"><Phone className="w-3 h-3" />{e.telephone}</span>}
                          <span>{new Date(e.createdAt).toLocaleDateString("fr-FR")}</span>
                        </div>
                        {e.motivation && <p className="text-xs text-muted-foreground mt-2 italic">"{e.motivation}"</p>}
                      </div>
                      <ConfirmDialog
                        title="Supprimer cette inscription ?"
                        description={`L'inscription de ${e.userName} sera définitivement supprimée.`}
                        onConfirm={() => deleteEnrollment(e.formationId, e.id, e.userName)}
                      >
                        <Button size="sm" variant="ghost" className="text-destructive shrink-0"><Trash2 className="w-3.5 h-3.5" /></Button>
                      </ConfirmDialog>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </TabsContent>

        <TabsContent value="historique" className="mt-6">
          <div className="space-y-2">
            {history.length === 0 ? (
              <div className="text-center py-12 text-muted-foreground">
                <History className="w-10 h-10 mx-auto mb-3 opacity-40" />
                <p>Aucun historique disponible.</p>
              </div>
            ) : history.map((h, i) => (
              <div key={i} className="flex items-center gap-3 p-3 bg-muted/30 rounded-lg text-sm">
                <div className={`w-2 h-2 rounded-full shrink-0 ${h.type === "suppression" ? "bg-red-400" : h.type === "formation" ? "bg-green-400" : "bg-blue-400"}`} />
                <span className="flex-1">{h.description}</span>
                <span className="text-xs text-muted-foreground">{new Date(h.date).toLocaleDateString("fr-FR")}</span>
              </div>
            ))}
          </div>
        </TabsContent>
      </Tabs>

      <MessagingPanel open={messagingOpen} onOpenChange={setMessagingOpen} />
    </div>
  );
}
