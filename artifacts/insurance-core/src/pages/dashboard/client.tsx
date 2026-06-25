import { useState, useEffect } from "react";
import { Link } from "wouter";
import { motion } from "framer-motion";
import { useAuth } from "@/hooks/use-auth";
import { apiGet } from "@/hooks/use-api";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useGetStats } from "@workspace/api-client-react";
import {
  Shield, Users, BookOpen, MessageSquare, Radio, Bell,
  HelpCircle, Tag, History, CheckCircle2, FileText, ShieldCheck
} from "lucide-react";
import { MessagingPanel } from "@/components/messaging-panel";

interface Enrollment { id: number; formationId: number; formationTitre?: string; statut: string; createdAt: string; }
interface Question { id: number; question: string; isAnswered: boolean; createdAt: string; }
interface Quote { id: number; type: string; status: string; amount: string | null; createdAt: string; insuranceCompanyId: number; }
interface InsuranceSub { id: number; status: string; createdAt: string; insuranceCompanyId: number; }
interface PromoSub { id: number; status: string; createdAt: string; promotionId: number; }

export default function ClientDashboard() {
  const { user } = useAuth();
  const { data: stats } = useGetStats();
  const [enrollments, setEnrollments] = useState<Enrollment[]>([]);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [quotes, setQuotes] = useState<Quote[]>([]);
  const [insuranceSubs, setInsuranceSubs] = useState<InsuranceSub[]>([]);
  const [promoSubs, setPromoSubs] = useState<PromoSub[]>([]);
  const [messagingOpen, setMessagingOpen] = useState(false);

  const profileLabel = user?.profileType === "participant" ? "Professionnel" : "Client";
  const profileColor = user?.profileType === "participant" ? "bg-green-100 text-green-700" : "bg-blue-100 text-blue-700";

  useEffect(() => {
    apiGet<Enrollment[]>("/formations/mes-inscriptions").catch(() => []).then(setEnrollments);
    apiGet<Question[]>("/questions?mine=true").catch(() => []).then(d => setQuestions(Array.isArray(d) ? d : []));
    apiGet<Quote[]>("/quotes/my").catch(() => []).then(setQuotes);
    apiGet<InsuranceSub[]>("/subscriptions/my").catch(() => []).then(setInsuranceSubs);
    apiGet<PromoSub[]>("/promotion-subscriptions/my").catch(() => []).then(setPromoSubs);
  }, []);

  return (
    <div className="space-y-8">
      <div className="flex items-end justify-between flex-wrap gap-4">
        <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}>
          <h1 className="text-3xl font-bold mb-1">Mon Espace</h1>
          <p className="text-muted-foreground">
            Bienvenue, <span className="text-primary font-semibold">{user?.name}</span>
            <span className={`ml-2 text-xs px-2 py-0.5 rounded-full ${profileColor}`}>{profileLabel}</span>
          </p>
        </motion.div>
        <Button variant="secondary" size="sm" onClick={() => setMessagingOpen(true)}>
          <MessageSquare className="w-4 h-4 mr-1" />Messages
        </Button>
      </div>

      <Card className="border-primary/20">
        <CardHeader className="bg-gradient-to-r from-primary/5 to-blue-50/30 pb-4">
          <CardTitle className="flex items-center gap-2"><Shield className="w-5 h-5 text-primary" />Mon profil</CardTitle>
        </CardHeader>
        <CardContent className="pt-5">
          <div className="grid grid-cols-2 gap-4 text-sm">
            {[
              ["Nom", user?.name], ["Email", user?.email],
              ["Téléphone", user?.telephone || "Non renseigné"],
              ["Ville", user?.ville || "Non renseignée"],
              ["Statut", user?.isApproved ? "✅ Validé" : "⏳ En attente"],
            ].map(([label, value]) => (
              <div key={String(label)}>
                <p className="text-muted-foreground text-xs mb-0.5">{label}</p>
                <p className="font-medium">{value}</p>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      <Tabs defaultValue="acces">
        <TabsList className="flex-wrap h-auto">
          <TabsTrigger value="acces">Accès rapide</TabsTrigger>
          <TabsTrigger value="inscriptions">Inscriptions ({enrollments.length})</TabsTrigger>
          <TabsTrigger value="assurances">Mes Assurances ({insuranceSubs.length})</TabsTrigger>
          <TabsTrigger value="devis">Mes Devis ({quotes.length})</TabsTrigger>
          <TabsTrigger value="promotions">Mes Promos ({promoSubs.length})</TabsTrigger>
          <TabsTrigger value="questions">Mes Questions ({questions.length})</TabsTrigger>
          <TabsTrigger value="historique">Historique</TabsTrigger>
        </TabsList>

        <TabsContent value="acces" className="mt-6">
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
            {[
              { href: "/courtiers", label: "Courtiers agréés", desc: `${stats?.totalBrokers || 0} courtiers MINFI`, icon: Users, color: "bg-blue-500" },
              { href: "/assurances", label: "Types d'assurance", desc: `${stats?.insuranceTypes || 0} catégories`, icon: Shield, color: "bg-green-500" },
              { href: "/formations", label: "Formations", desc: `${stats?.totalFormations || 0} programmes`, icon: BookOpen, color: "bg-purple-500" },
              { href: "/questions", label: "Questions aux pros", desc: "Posez vos questions", icon: HelpCircle, color: "bg-orange-500" },
              { href: "/promotions", label: "Promotions", desc: "Codes promo actifs", icon: Tag, color: "bg-red-500" },
              { href: "/newsletters", label: "Newsletter", desc: "S'abonner", icon: Bell, color: "bg-teal-500" },
            ].map((item, i) => (
              <motion.div key={item.href} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.06 }}>
                <Link href={item.href}>
                  <div className="bg-card border border-border rounded-2xl p-4 hover:border-primary/40 hover:shadow-md transition-all cursor-pointer group">
                    <div className={`${item.color} p-2.5 rounded-xl text-white w-fit mb-3`}><item.icon className="w-5 h-5" /></div>
                    <p className="font-semibold text-sm group-hover:text-primary transition-colors">{item.label}</p>
                    <p className="text-xs text-muted-foreground mt-0.5">{item.desc}</p>
                  </div>
                </Link>
              </motion.div>
            ))}
          </div>
          <Card className="bg-primary/5 border-primary/20 mt-4">
            <CardContent className="p-5">
              <h3 className="font-bold mb-2 flex items-center gap-2"><Shield className="w-4 h-4 text-primary" />Bon à savoir</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">
                L'assurance RC automobile est <strong>obligatoire</strong> au Cameroun. Tous les véhicules
                circulant sur le territoire doivent en être munis. Retrouvez la liste des 123 courtiers agréés
                MINFI 2026 dans la section "Courtiers".
              </p>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="inscriptions" className="mt-6">
          {enrollments.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">
              <BookOpen className="w-10 h-10 mx-auto mb-3 opacity-40" />
              <p className="mb-3">Vous n'êtes inscrit à aucune formation pour le moment.</p>
              <Link href="/formations"><Button variant="outline" size="sm">Voir les formations</Button></Link>
            </div>
          ) : (
            <div className="space-y-3">
              {enrollments.map(e => (
                <div key={e.id} className="bg-card border rounded-xl p-4 flex items-center justify-between gap-4">
                  <div>
                    <p className="font-semibold">{e.formationTitre || `Formation #${e.formationId}`}</p>
                    <p className="text-xs text-muted-foreground mt-0.5">Inscrit le {new Date(e.createdAt).toLocaleDateString("fr-FR")}</p>
                  </div>
                  <span className={`text-xs px-2 py-0.5 rounded-full ${e.statut === "approuve" ? "bg-green-100 text-green-700" : "bg-amber-100 text-amber-700"}`}>
                    {e.statut === "approuve" ? "✓ Approuvé" : "⏳ En attente"}
                  </span>
                </div>
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="assurances" className="mt-6">
          {insuranceSubs.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">
              <ShieldCheck className="w-10 h-10 mx-auto mb-3 opacity-40" />
              <p className="mb-3">Vous n'avez souscrit à aucune assurance.</p>
              <Link href="/assurances"><Button variant="outline" size="sm">Découvrir les offres</Button></Link>
            </div>
          ) : (
            <div className="space-y-3">
              {insuranceSubs.map(s => (
                <div key={s.id} className="bg-card border rounded-xl p-4 flex items-center justify-between gap-4">
                  <div>
                    <p className="font-semibold">Compagnie #{s.insuranceCompanyId}</p>
                    <p className="text-xs text-muted-foreground mt-0.5">Souscrit le {new Date(s.createdAt).toLocaleDateString("fr-FR")}</p>
                  </div>
                  <span className={`text-xs px-2 py-0.5 rounded-full ${s.status === "active" ? "bg-green-100 text-green-700" : "bg-amber-100 text-amber-700"}`}>
                    {s.status === "active" ? "Active" : "En cours"}
                  </span>
                </div>
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="devis" className="mt-6">
          {quotes.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">
              <FileText className="w-10 h-10 mx-auto mb-3 opacity-40" />
              <p>Aucun devis demandé.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {quotes.map(q => (
                <div key={q.id} className="bg-card border rounded-xl p-4">
                  <div className="flex justify-between items-start">
                    <div>
                      <p className="font-semibold capitalize">{q.type}</p>
                      <p className="text-xs text-muted-foreground mt-0.5">Demande du {new Date(q.createdAt).toLocaleDateString("fr-FR")}</p>
                      {q.amount && <p className="text-sm font-medium text-primary mt-2">Montant estimé : {q.amount} FCFA</p>}
                    </div>
                    <span className={`text-xs px-2 py-0.5 rounded-full ${q.status === "approved" ? "bg-green-100 text-green-700" : "bg-amber-100 text-amber-700"}`}>
                      {q.status}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="promotions" className="mt-6">
          {promoSubs.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">
              <Tag className="w-10 h-10 mx-auto mb-3 opacity-40" />
              <p className="mb-3">Aucune promotion souscrite.</p>
              <Link href="/promotions"><Button variant="outline" size="sm">Voir les promotions</Button></Link>
            </div>
          ) : (
            <div className="space-y-3">
              {promoSubs.map(s => (
                <div key={s.id} className="bg-card border rounded-xl p-4 flex items-center justify-between gap-4">
                  <div>
                    <p className="font-semibold">Promotion #{s.promotionId}</p>
                    <p className="text-xs text-muted-foreground mt-0.5">Souscrit le {new Date(s.createdAt).toLocaleDateString("fr-FR")}</p>
                  </div>
                  <span className={`text-xs px-2 py-0.5 rounded-full bg-blue-100 text-blue-700`}>
                    {s.status}
                  </span>
                </div>
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="questions" className="mt-6">
          {questions.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">
              <HelpCircle className="w-10 h-10 mx-auto mb-3 opacity-40" />
              <p className="mb-3">Vous n'avez posé aucune question.</p>
              <Link href="/questions"><Button variant="outline" size="sm">Poser une question</Button></Link>
            </div>
          ) : (
            <div className="space-y-3">
              {questions.map(q => (
                <div key={q.id} className="bg-card border rounded-xl p-4">
                  <div className="flex items-start justify-between gap-4">
                    <p className="text-sm font-medium">{q.question}</p>
                    <span className={`text-xs px-2 py-0.5 rounded-full shrink-0 ${q.isAnswered ? "bg-green-100 text-green-700" : "bg-amber-100 text-amber-700"}`}>
                      {q.isAnswered ? <><CheckCircle2 className="w-3 h-3 inline mr-0.5" />Répondue</> : "En attente"}
                    </span>
                  </div>
                  <p className="text-xs text-muted-foreground mt-2">{new Date(q.createdAt).toLocaleDateString("fr-FR")}</p>
                </div>
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="historique" className="mt-6">
          <div className="space-y-3">
            {[...enrollments.map(e => ({
              type: "inscription", description: `Inscription à ${e.formationTitre || `Formation #${e.formationId}`}`, date: e.createdAt
            })), ...questions.map(q => ({
              type: "question", description: `Question posée : ${q.question.slice(0, 60)}${q.question.length > 60 ? "..." : ""}`, date: q.createdAt
            }))].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()).map((h, i) => (
              <div key={i} className="flex items-center gap-3 p-3 bg-muted/30 rounded-lg text-sm">
                <div className={`w-2 h-2 rounded-full shrink-0 ${h.type === "inscription" ? "bg-purple-400" : "bg-blue-400"}`} />
                <span className="flex-1">{h.description}</span>
                <span className="text-xs text-muted-foreground">{new Date(h.date).toLocaleDateString("fr-FR")}</span>
              </div>
            ))}
            {enrollments.length === 0 && questions.length === 0 && (
              <div className="text-center py-12 text-muted-foreground">
                <History className="w-10 h-10 mx-auto mb-3 opacity-40" />
                <p>Aucune activité enregistrée.</p>
              </div>
            )}
          </div>
        </TabsContent>
      </Tabs>

      <MessagingPanel open={messagingOpen} onOpenChange={setMessagingOpen} />
    </div>
  );
}
