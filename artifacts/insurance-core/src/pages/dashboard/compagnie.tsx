import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { useAuth } from "@/hooks/use-auth";
import { apiGet, apiPost, apiDelete, apiPatch } from "@/hooks/use-api";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Building2, Tag, MessageSquare, Mail, Users, CheckCircle2, Clock, Plus, Trash2, Send, History } from "lucide-react";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { MessagingPanel } from "@/components/messaging-panel";

interface Promo { id: number; titre: string; codePromo: string; reduction: string; dateExpiration: string; isActive: boolean; }
interface Forum { id: number; title: string; category: string; repliesCount: number; createdAt: string; }
interface Newsletter { id: number; title: string; isPublished: boolean; createdAt: string; }
interface HistItem { type: string; description: string; date: string; }

const ASSURANCE_CATS = ["Automobile", "Vie", "Santé", "Habitation", "Responsabilité", "Transport", "Dommages", "Agriculture"];
const FORUM_CATS = ["general", "assurance-vie", "automobile", "sante", "formation", "regulation"];

export default function CompagnieDashboard() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [promos, setPromos] = useState<Promo[]>([]);
  const [forums, setForums] = useState<Forum[]>([]);
  const [newsletters, setNewsletters] = useState<Newsletter[]>([]);
  const [history, setHistory] = useState<HistItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [promoDialog, setPromoDialog] = useState(false);
  const [forumDialog, setForumDialog] = useState(false);
  const [nlDialog, setNlDialog] = useState(false);
  const [messagingOpen, setMessagingOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [promoForm, setPromoForm] = useState({ titre: "", description: "", codePromo: "", reduction: "", dateDebut: "", dateExpiration: "", categorieAssurance: "Automobile" });
  const [forumForm, setForumForm] = useState({ title: "", content: "", category: "general" });
  const [nlForm, setNlForm] = useState({ title: "", content: "", excerpt: "" });

  useEffect(() => {
    Promise.all([
      apiGet<Promo[]>("/promotions").catch(() => []),
      apiGet<{ data: Forum[] }>("/forums").catch(() => ({ data: [] })),
      apiGet<Newsletter[]>("/newsletters/mes-editions").catch(() => []),
    ]).then(([prms, fms, nls]) => {
      setPromos(prms.filter((p: any) => p.compagnieId === user?.id || p.compagnieNom?.includes(user?.organisation || user?.name || "")));
      setForums(fms.data.filter((f: any) => f.authorName === user?.name));
      setNewsletters(nls);
    }).finally(() => setLoading(false));
  }, [user]);

  function addHist(type: string, description: string) {
    setHistory(prev => [{ type, description, date: new Date().toISOString() }, ...prev.slice(0, 19)]);
  }

  async function createPromo() {
    if (!promoForm.titre || !promoForm.codePromo || !promoForm.reduction || !promoForm.dateDebut || !promoForm.dateExpiration) {
      toast({ variant: "destructive", title: "Champs requis manquants" }); return;
    }
    setSubmitting(true);
    try {
      const p = await apiPost<Promo>("/promotions", {
        ...promoForm,
        compagnieNom: user?.organisation || user?.name || "",
      });
      setPromos(prev => [p, ...prev]);
      setPromoDialog(false);
      setPromoForm({ titre: "", description: "", codePromo: "", reduction: "", dateDebut: "", dateExpiration: "", categorieAssurance: "Automobile" });
      addHist("promotion", `Promotion créée : ${p.titre}`);
      toast({ title: "Promotion créée !" });
    } catch (e: any) { toast({ variant: "destructive", title: "Erreur", description: e.message }); }
    finally { setSubmitting(false); }
  }

  async function createForum() {
    if (!forumForm.title || !forumForm.content) { toast({ variant: "destructive", title: "Champs requis" }); return; }
    setSubmitting(true);
    try {
      const f = await apiPost<Forum>("/forums", forumForm);
      setForums(prev => [f, ...prev]);
      setForumDialog(false);
      setForumForm({ title: "", content: "", category: "general" });
      addHist("forum", `Forum créé : ${f.title}`);
      toast({ title: "Forum créé !" });
    } catch (e: any) { toast({ variant: "destructive", title: "Erreur", description: e.message }); }
    finally { setSubmitting(false); }
  }

  async function createNewsletter(publish: boolean) {
    if (!nlForm.title || !nlForm.content) { toast({ variant: "destructive", title: "Champs requis" }); return; }
    setSubmitting(true);
    try {
      const nl = await apiPost<Newsletter>("/newsletters/editions", { ...nlForm, isPublished: publish });
      if (publish) await apiPatch(`/newsletters/editions/${nl.id}/publish`, {}).catch(() => {});
      setNewsletters(prev => [{ ...nl, isPublished: publish }, ...prev]);
      setNlDialog(false);
      setNlForm({ title: "", content: "", excerpt: "" });
      addHist("newsletter", `Newsletter ${publish ? "publiée" : "sauvegardée"} : ${nl.title}`);
      toast({ title: publish ? "Newsletter publiée !" : "Brouillon enregistré" });
    } catch (e: any) { toast({ variant: "destructive", title: "Erreur", description: e.message }); }
    finally { setSubmitting(false); }
  }

  return (
    <div className="space-y-8">
      <div className="flex items-end justify-between flex-wrap gap-4">
        <div className="flex items-center gap-3">
          <div className="bg-blue-100 p-2.5 rounded-xl"><Building2 className="w-6 h-6 text-blue-600" /></div>
          <div>
            <h1 className="text-3xl font-bold">Espace Compagnie</h1>
            <p className="text-muted-foreground">{user?.organisation || user?.name}</p>
          </div>
        </div>
        <div className="flex gap-2 flex-wrap">
          <Button variant="secondary" size="sm" onClick={() => setMessagingOpen(true)}>
            <MessageSquare className="w-4 h-4 mr-1" />Messages
          </Button>
          <Dialog open={promoDialog} onOpenChange={setPromoDialog}>
            <DialogTrigger asChild><Button size="sm"><Tag className="w-4 h-4 mr-1" />Promotion</Button></DialogTrigger>
            <DialogContent className="max-w-lg max-h-[85vh] overflow-y-auto">
              <DialogHeader><DialogTitle>Créer une promotion</DialogTitle></DialogHeader>
              <div className="space-y-3 mt-2">
                <Input placeholder="Titre *" value={promoForm.titre} onChange={e => setPromoForm({...promoForm, titre: e.target.value})} />
                <Textarea rows={2} placeholder="Description" value={promoForm.description} onChange={e => setPromoForm({...promoForm, description: e.target.value})} />
                <div className="grid grid-cols-2 gap-3">
                  <Input placeholder="Code promo *" value={promoForm.codePromo} onChange={e => setPromoForm({...promoForm, codePromo: e.target.value.toUpperCase()})} />
                  <Input placeholder="Réduction (ex: -30%)" value={promoForm.reduction} onChange={e => setPromoForm({...promoForm, reduction: e.target.value})} />
                </div>
                <select className="w-full border rounded-lg px-3 py-2 text-sm bg-background" value={promoForm.categorieAssurance} onChange={e => setPromoForm({...promoForm, categorieAssurance: e.target.value})}>
                  {ASSURANCE_CATS.map(c => <option key={c}>{c}</option>)}
                </select>
                <div className="grid grid-cols-2 gap-3">
                  <div><label className="text-xs text-muted-foreground mb-1 block">Date début *</label><Input type="date" value={promoForm.dateDebut} onChange={e => setPromoForm({...promoForm, dateDebut: e.target.value})} /></div>
                  <div><label className="text-xs text-muted-foreground mb-1 block">Date expiration *</label><Input type="date" value={promoForm.dateExpiration} onChange={e => setPromoForm({...promoForm, dateExpiration: e.target.value})} /></div>
                </div>
                <Button className="w-full" onClick={createPromo} disabled={submitting}>Créer la promotion</Button>
              </div>
            </DialogContent>
          </Dialog>
          <Dialog open={forumDialog} onOpenChange={setForumDialog}>
            <DialogTrigger asChild><Button variant="outline" size="sm"><MessageSquare className="w-4 h-4 mr-1" />Forum</Button></DialogTrigger>
            <DialogContent className="max-w-lg">
              <DialogHeader><DialogTitle>Créer un forum</DialogTitle></DialogHeader>
              <div className="space-y-3 mt-2">
                <Input placeholder="Titre *" value={forumForm.title} onChange={e => setForumForm({...forumForm, title: e.target.value})} />
                <select className="w-full border rounded-lg px-3 py-2 text-sm bg-background" value={forumForm.category} onChange={e => setForumForm({...forumForm, category: e.target.value})}>
                  {FORUM_CATS.map(c => <option key={c}>{c}</option>)}
                </select>
                <Textarea rows={3} placeholder="Description *" value={forumForm.content} onChange={e => setForumForm({...forumForm, content: e.target.value})} />
                <Button className="w-full" onClick={createForum} disabled={submitting}>Créer le forum</Button>
              </div>
            </DialogContent>
          </Dialog>
          <Dialog open={nlDialog} onOpenChange={setNlDialog}>
            <DialogTrigger asChild><Button variant="outline" size="sm"><Mail className="w-4 h-4 mr-1" />Newsletter</Button></DialogTrigger>
            <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
              <DialogHeader><DialogTitle>Rédiger une newsletter</DialogTitle></DialogHeader>
              <div className="space-y-3 mt-2">
                <Input placeholder="Titre *" value={nlForm.title} onChange={e => setNlForm({...nlForm, title: e.target.value})} />
                <Input placeholder="Résumé" value={nlForm.excerpt} onChange={e => setNlForm({...nlForm, excerpt: e.target.value})} />
                <Textarea rows={8} placeholder="Contenu *" value={nlForm.content} onChange={e => setNlForm({...nlForm, content: e.target.value})} />
                <div className="flex gap-2">
                  <Button variant="outline" className="flex-1" onClick={() => createNewsletter(false)} disabled={submitting}>Brouillon</Button>
                  <Button className="flex-1" onClick={() => createNewsletter(true)} disabled={submitting}><Send className="w-4 h-4 mr-1" />Publier</Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      <Card className={user?.isApproved ? "border-green-200 bg-green-50/30" : "border-amber-200 bg-amber-50/30"}>
        <CardContent className="p-5 flex items-center gap-4">
          {user?.isApproved ? <CheckCircle2 className="w-8 h-8 text-green-500 shrink-0" /> : <Clock className="w-8 h-8 text-amber-500 shrink-0" />}
          <div>
            <p className="font-bold">{user?.isApproved ? "Compagnie validée" : "Validation en attente"}</p>
            <p className="text-sm text-muted-foreground">{user?.isApproved ? "Votre compagnie est référencée et vos promotions sont visibles." : "Notre équipe vérifie vos documents. Vous serez notifié."}</p>
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-3 gap-4">
        {[
          { label: "Promotions actives", value: promos.filter(p => p.isActive).length, icon: Tag, color: "text-orange-600" },
          { label: "Forums créés", value: forums.length, icon: MessageSquare, color: "text-purple-600" },
          { label: "Newsletters", value: newsletters.filter(n => n.isPublished).length, icon: Mail, color: "text-blue-600" },
        ].map((s, i) => (
          <motion.div key={s.label} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.07 }}>
            <Card><CardContent className="p-5 flex items-center gap-3">
              <s.icon className={`w-6 h-6 ${s.color}`} />
              <div><p className="text-2xl font-bold">{s.value}</p><p className="text-xs text-muted-foreground">{s.label}</p></div>
            </CardContent></Card>
          </motion.div>
        ))}
      </div>

      <Tabs defaultValue="promotions">
        <TabsList>
          <TabsTrigger value="promotions">Promotions ({promos.length})</TabsTrigger>
          <TabsTrigger value="forums">Forums ({forums.length})</TabsTrigger>
          <TabsTrigger value="newsletters">Newsletters ({newsletters.length})</TabsTrigger>
          <TabsTrigger value="historique">Historique</TabsTrigger>
        </TabsList>

        <TabsContent value="promotions" className="mt-6 space-y-3">
          {promos.length === 0 ? <div className="text-center py-12 text-muted-foreground"><Tag className="w-10 h-10 mx-auto mb-3 opacity-40" /><p>Aucune promotion créée.</p></div>
          : promos.map(p => (
            <div key={p.id} className="bg-card border rounded-xl p-4 flex items-center justify-between gap-4">
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1"><p className="font-semibold">{p.titre}</p><Badge variant="secondary">{p.reduction}</Badge></div>
                <p className="font-mono text-sm text-primary">{p.codePromo}</p>
                <p className="text-xs text-muted-foreground">Expire le {new Date(p.dateExpiration).toLocaleDateString("fr-FR")}</p>
              </div>
              <ConfirmDialog title="Supprimer cette promotion ?" description="Le code promo ne sera plus disponible." onConfirm={async () => { await apiDelete(`/promotions/${p.id}`); setPromos(prev => prev.filter(x => x.id !== p.id)); addHist("suppression", `Promotion supprimée : ${p.titre}`); toast({ title: "Supprimée" }); }}>
                <Button size="sm" variant="ghost" className="text-destructive shrink-0"><Trash2 className="w-4 h-4" /></Button>
              </ConfirmDialog>
            </div>
          ))}
        </TabsContent>

        <TabsContent value="forums" className="mt-6 space-y-3">
          {forums.length === 0 ? <div className="text-center py-12 text-muted-foreground"><MessageSquare className="w-10 h-10 mx-auto mb-3 opacity-40" /><p>Aucun forum créé.</p></div>
          : forums.map(f => (
            <div key={f.id} className="bg-card border rounded-xl p-4 flex items-center justify-between gap-4">
              <div className="flex-1"><p className="font-semibold">{f.title}</p><div className="flex gap-2 mt-1 text-xs text-muted-foreground"><Badge variant="outline" className="text-xs">{f.category}</Badge><span>{f.repliesCount} réponse{f.repliesCount > 1 ? "s" : ""}</span></div></div>
              <ConfirmDialog title="Supprimer ce forum ?" description="Toutes les réponses seront supprimées." onConfirm={async () => { await apiDelete(`/forums/${f.id}`); setForums(prev => prev.filter(x => x.id !== f.id)); addHist("suppression", `Forum supprimé : ${f.title}`); toast({ title: "Supprimé" }); }}>
                <Button size="sm" variant="ghost" className="text-destructive shrink-0"><Trash2 className="w-4 h-4" /></Button>
              </ConfirmDialog>
            </div>
          ))}
        </TabsContent>

        <TabsContent value="newsletters" className="mt-6 space-y-3">
          {newsletters.length === 0 ? <div className="text-center py-12 text-muted-foreground"><Mail className="w-10 h-10 mx-auto mb-3 opacity-40" /><p>Aucune newsletter.</p></div>
          : newsletters.map(nl => (
            <div key={nl.id} className="bg-card border rounded-xl p-4 flex items-center justify-between gap-4">
              <div className="flex-1"><Badge variant={nl.isPublished ? "default" : "secondary"} className="text-xs mb-1">{nl.isPublished ? "Publiée" : "Brouillon"}</Badge><p className="font-semibold">{nl.title}</p><p className="text-xs text-muted-foreground">{new Date(nl.createdAt).toLocaleDateString("fr-FR")}</p></div>
              <div className="flex gap-1">
                {!nl.isPublished && <Button size="sm" variant="outline" className="text-xs" onClick={async () => { await apiPatch(`/newsletters/editions/${nl.id}/publish`, {}); setNewsletters(prev => prev.map(n => n.id === nl.id ? {...n, isPublished: true} : n)); toast({ title: "Publiée !" }); }}><Send className="w-3 h-3 mr-1" />Publier</Button>}
                <ConfirmDialog title="Supprimer cette newsletter ?" description="Action irréversible." onConfirm={async () => { await apiDelete(`/newsletters/editions/${nl.id}`); setNewsletters(prev => prev.filter(n => n.id !== nl.id)); toast({ title: "Supprimée" }); }}>
                  <Button size="sm" variant="ghost" className="text-destructive"><Trash2 className="w-3.5 h-3.5" /></Button>
                </ConfirmDialog>
              </div>
            </div>
          ))}
        </TabsContent>

        <TabsContent value="historique" className="mt-6 space-y-2">
          {history.length === 0 ? <div className="text-center py-12 text-muted-foreground"><History className="w-10 h-10 mx-auto mb-3 opacity-40" /><p>Aucun historique.</p></div>
          : history.map((h, i) => (
            <div key={i} className="flex items-center gap-3 p-3 bg-muted/30 rounded-lg text-sm">
              <div className={`w-2 h-2 rounded-full shrink-0 ${h.type === "suppression" ? "bg-red-400" : h.type === "promotion" ? "bg-orange-400" : "bg-blue-400"}`} />
              <span className="flex-1">{h.description}</span>
              <span className="text-xs text-muted-foreground">{new Date(h.date).toLocaleDateString("fr-FR")}</span>
            </div>
          ))}
        </TabsContent>
      </Tabs>

      <MessagingPanel open={messagingOpen} onOpenChange={setMessagingOpen} />
    </div>
  );
}
