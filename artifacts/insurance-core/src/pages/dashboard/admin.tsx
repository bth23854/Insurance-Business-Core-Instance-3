import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { useAuth } from "@/hooks/use-auth";
import { apiGet, apiPatch, apiDelete } from "@/hooks/use-api";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ConfirmDialog } from "@/components/confirm-dialog";
import {
  Users, Building2, BookOpen, MessageSquare, Shield, CheckCircle2,
  XCircle, Search, BarChart3, TrendingUp, Trash2, History
} from "lucide-react";
import { useGetStats } from "@workspace/api-client-react";
import { MessagingPanel } from "@/components/messaging-panel";

interface DashUser {
  id: number; name: string; email: string; profileType: string; role: string;
  isApproved: boolean; isActive: boolean; createdAt: string;
}
interface HistItem { type: string; description: string; date: string; }

const PROFILE_COLORS: Record<string, string> = {
  admin: "bg-red-100 text-red-700", bloggueur: "bg-purple-100 text-purple-700",
  journaliste: "bg-orange-100 text-orange-700", client: "bg-blue-100 text-blue-700",
  ecole: "bg-teal-100 text-teal-700", compagnie: "bg-green-100 text-green-700",
  participant: "bg-gray-100 text-gray-700",
};

export default function AdminDashboard() {
  const { user } = useAuth();
  const { toast } = useToast();
  const { data: stats } = useGetStats();
  const [dashUsers, setDashUsers] = useState<DashUser[]>([]);
  const [search, setSearch] = useState("");
  const [loadingUsers, setLoadingUsers] = useState(true);
  const [history, setHistory] = useState<HistItem[]>([]);
  const [messagingOpen, setMessagingOpen] = useState(false);

  useEffect(() => {
    apiGet<{ data: DashUser[] }>("/users?limit=100")
      .then((d) => setDashUsers(d.data))
      .catch(() => {})
      .finally(() => setLoadingUsers(false));
  }, []);

  const filtered = dashUsers.filter((u) =>
    search ? u.name.toLowerCase().includes(search.toLowerCase()) || u.email.toLowerCase().includes(search.toLowerCase()) : true
  );

  const pending = dashUsers.filter((u) => !u.isApproved && !["client", "participant"].includes(u.profileType));

  function addHist(type: string, description: string) {
    setHistory(prev => [{ type, description, date: new Date().toISOString() }, ...prev.slice(0, 29)]);
  }

  async function approve(id: number, name: string) {
    try {
      await apiPatch(`/users/${id}/approve`, {});
      setDashUsers((prev) => prev.map((u) => u.id === id ? { ...u, isApproved: true } : u));
      addHist("approbation", `Profil approuvé : ${name}`);
      toast({ title: "Profil approuvé" });
    } catch (e: any) { toast({ variant: "destructive", title: "Erreur", description: e.message }); }
  }

  async function toggle(id: number, name: string, currentState: boolean) {
    try {
      const res: any = await apiPatch(`/users/${id}/toggle-active`, {});
      setDashUsers((prev) => prev.map((u) => u.id === id ? { ...u, isActive: res.isActive } : u));
      addHist("statut", `${res.isActive ? "Compte activé" : "Compte désactivé"} : ${name}`);
      toast({ title: `Compte ${res.isActive ? "activé" : "désactivé"}` });
    } catch (e: any) { toast({ variant: "destructive", title: "Erreur", description: e.message }); }
  }

  async function deleteUser(id: number, name: string) {
    try {
      await apiDelete(`/users/${id}`);
      setDashUsers(prev => prev.filter(u => u.id !== id));
      addHist("suppression", `Utilisateur supprimé : ${name}`);
      toast({ title: "Utilisateur supprimé" });
    } catch (e: any) { toast({ variant: "destructive", title: "Erreur", description: e.message }); }
  }

  return (
    <div className="space-y-8">
      <div className="flex items-end justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-3xl font-bold mb-1">Dashboard Administrateur</h1>
          <p className="text-muted-foreground">Gestion complète de la plateforme InsuranceCore Cameroun</p>
        </div>
        <Button variant="secondary" size="sm" onClick={() => setMessagingOpen(true)}>
          <MessageSquare className="w-4 h-4 mr-1" />Messages
        </Button>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: "Courtiers MINFI", value: stats?.totalBrokers || 0, icon: Users, color: "text-blue-600" },
          { label: "Compagnies", value: stats?.totalCompanies || 0, icon: Building2, color: "text-green-600" },
          { label: "Formations", value: stats?.totalFormations || 0, icon: BookOpen, color: "text-purple-600" },
          { label: "Utilisateurs", value: dashUsers.length, icon: TrendingUp, color: "text-orange-600" },
        ].map((stat, i) => (
          <motion.div key={stat.label} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.07 }}>
            <Card>
              <CardContent className="p-5">
                <div className="flex items-center justify-between mb-3">
                  <stat.icon className={`w-5 h-5 ${stat.color}`} />
                  <span className="text-2xl font-bold">{stat.value}</span>
                </div>
                <p className="text-xs text-muted-foreground font-medium uppercase tracking-wider">{stat.label}</p>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </div>

      <Tabs defaultValue="pending">
        <TabsList>
          <TabsTrigger value="pending" className="relative">
            En attente
            {pending.length > 0 && <span className="ml-2 bg-red-500 text-white text-xs rounded-full min-w-[20px] h-5 flex items-center justify-center px-1">{pending.length}</span>}
          </TabsTrigger>
          <TabsTrigger value="users">Tous les utilisateurs ({dashUsers.length})</TabsTrigger>
          <TabsTrigger value="platform">Plateforme</TabsTrigger>
          <TabsTrigger value="historique">Historique</TabsTrigger>
        </TabsList>

        <TabsContent value="pending" className="mt-6">
          <h3 className="font-semibold mb-4">Profils en attente de validation ({pending.length})</h3>
          {pending.length === 0 ? (
            <div className="text-center py-10 text-muted-foreground flex flex-col items-center gap-2">
              <CheckCircle2 className="w-10 h-10 text-green-500 opacity-60" />
              <p>Aucun profil en attente ✓</p>
            </div>
          ) : (
            <div className="space-y-3">
              {pending.map((u) => (
                <div key={u.id} className="bg-card border border-amber-200 rounded-xl p-4 flex items-center justify-between gap-4">
                  <div>
                    <p className="font-semibold">{u.name}</p>
                    <p className="text-sm text-muted-foreground">{u.email}</p>
                    <span className={`text-xs px-2 py-0.5 rounded-full mt-1 inline-block ${PROFILE_COLORS[u.profileType] || ""}`}>{u.profileType}</span>
                  </div>
                  <div className="flex gap-2 flex-wrap">
                    <Button size="sm" variant="outline" className="text-green-600 border-green-300 hover:bg-green-50" onClick={() => approve(u.id, u.name)}>
                      <CheckCircle2 className="w-4 h-4 mr-1" />Approuver
                    </Button>
                    <ConfirmDialog
                      title={`Supprimer le compte de ${u.name} ?`}
                      description="Toutes les données de cet utilisateur seront définitivement supprimées. Cette action est irréversible."
                      onConfirm={() => deleteUser(u.id, u.name)}
                    >
                      <Button size="sm" variant="outline" className="text-destructive border-red-300 hover:bg-red-50">
                        <Trash2 className="w-4 h-4 mr-1" />Supprimer
                      </Button>
                    </ConfirmDialog>
                  </div>
                </div>
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="users" className="mt-6">
          <div className="flex items-center gap-3 mb-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input className="pl-10" placeholder="Rechercher par nom ou email..." value={search} onChange={(e) => setSearch(e.target.value)} />
            </div>
          </div>
          {loadingUsers ? (
            <div className="text-center py-10 text-muted-foreground">Chargement...</div>
          ) : (
            <div className="overflow-x-auto rounded-xl border border-border">
              <table className="w-full text-sm">
                <thead className="bg-muted/50 text-xs uppercase tracking-wider text-muted-foreground">
                  <tr>
                    <th className="px-4 py-3 text-left">Nom</th>
                    <th className="px-4 py-3 text-left">Email</th>
                    <th className="px-4 py-3 text-left">Profil</th>
                    <th className="px-4 py-3 text-left">Statut</th>
                    <th className="px-4 py-3 text-left">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {filtered.map((u) => (
                    <tr key={u.id} className="hover:bg-muted/20">
                      <td className="px-4 py-3 font-medium">{u.name}</td>
                      <td className="px-4 py-3 text-muted-foreground text-xs">{u.email}</td>
                      <td className="px-4 py-3">
                        <span className={`text-xs px-2 py-0.5 rounded-full ${PROFILE_COLORS[u.profileType] || "bg-gray-100"}`}>{u.profileType}</span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1 flex-wrap">
                          <span className={`text-xs px-2 py-0.5 rounded-full ${u.isActive ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"}`}>{u.isActive ? "Actif" : "Inactif"}</span>
                          {!u.isApproved && <span className="text-xs bg-amber-100 text-amber-700 px-2 py-0.5 rounded-full">En attente</span>}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex gap-1">
                          {!u.isApproved && !["client", "participant"].includes(u.profileType) && (
                            <Button size="sm" variant="ghost" className="text-green-600 h-7 px-2 text-xs" onClick={() => approve(u.id, u.name)}>Approuver</Button>
                          )}
                          <Button size="sm" variant="ghost" className="text-muted-foreground h-7 px-2 text-xs" onClick={() => toggle(u.id, u.name, u.isActive)}>
                            {u.isActive ? "Désactiver" : "Activer"}
                          </Button>
                          {u.role !== "admin" && (
                            <ConfirmDialog
                              title={`Supprimer ${u.name} ?`}
                              description={`Tous les contenus de ${u.name} (articles, messages, inscriptions...) seront définitivement supprimés.`}
                              onConfirm={() => deleteUser(u.id, u.name)}
                            >
                              <Button size="sm" variant="ghost" className="text-destructive h-7 w-7 p-0"><Trash2 className="w-3.5 h-3.5" /></Button>
                            </ConfirmDialog>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </TabsContent>

        <TabsContent value="platform" className="mt-6">
          <div className="grid md:grid-cols-2 gap-6">
            <Card>
              <CardHeader><CardTitle className="flex items-center gap-2"><BarChart3 className="w-5 h-5 text-primary" />Résumé de la plateforme</CardTitle></CardHeader>
              <CardContent className="space-y-3">
                {[
                  ["Courtiers agréés MINFI 2026", stats?.totalBrokers || 0],
                  ["Types d'assurance couverts", stats?.insuranceTypes || 0],
                  ["Programmes de formation", stats?.totalFormations || 0],
                  ["Compagnies enregistrées", stats?.totalCompanies || 0],
                  ["Podcasts éducatifs", stats?.totalPodcasts || 0],
                  ["Utilisateurs inscrits", dashUsers.length],
                  ["En attente de validation", pending.length],
                ].map(([label, value]) => (
                  <div key={String(label)} className="flex items-center justify-between py-1 border-b border-border/50 last:border-0">
                    <span className="text-sm text-muted-foreground">{label}</span>
                    <span className="font-bold text-lg">{value}</span>
                  </div>
                ))}
              </CardContent>
            </Card>
            <Card>
              <CardHeader><CardTitle className="flex items-center gap-2"><Shield className="w-5 h-5 text-primary" />Compte Admin</CardTitle></CardHeader>
              <CardContent className="space-y-3">
                <div className="bg-muted/30 rounded-xl p-4 space-y-2 text-sm">
                  {[["Nom", user?.name], ["Email", user?.email], ["Rôle", "Administrateur"]].map(([l, v]) => (
                    <div key={String(l)} className="flex justify-between"><span className="text-muted-foreground">{l}</span><span className={`font-medium ${l === "Rôle" ? "text-red-600" : ""}`}>{v}</span></div>
                  ))}
                </div>
                <div className="mt-4 p-3 bg-red-50 border border-red-100 rounded-lg text-xs text-red-700">
                  ⚠ Les suppressions d'utilisateurs sont permanentes et entraînent la suppression de tous leurs contenus (articles, messages, inscriptions, podcasts...).
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="historique" className="mt-6 space-y-2">
          {history.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">
              <History className="w-10 h-10 mx-auto mb-3 opacity-40" />
              <p>Les actions de modération apparaîtront ici.</p>
            </div>
          ) : history.map((h, i) => (
            <div key={i} className="flex items-center gap-3 p-3 bg-muted/30 rounded-lg text-sm">
              <div className={`w-2 h-2 rounded-full shrink-0 ${h.type === "suppression" ? "bg-red-400" : h.type === "approbation" ? "bg-green-400" : "bg-blue-400"}`} />
              <span className="flex-1">{h.description}</span>
              <span className="text-xs text-muted-foreground">{new Date(h.date).toLocaleTimeString("fr-FR")}</span>
            </div>
          ))}
        </TabsContent>
      </Tabs>

      <MessagingPanel open={messagingOpen} onOpenChange={setMessagingOpen} />
    </div>
  );
}
