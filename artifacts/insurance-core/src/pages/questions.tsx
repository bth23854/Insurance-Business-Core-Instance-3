import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { apiGet, apiPost, apiPatch } from "@/hooks/use-api";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { HelpCircle, Send, ChevronDown, ChevronUp, Lock, CheckCircle2, MessageCircle } from "lucide-react";
import { Link } from "wouter";

interface Question {
  id: number; question: string; authorName: string; professionalName: string | null;
  categorie: string; reponse: string | null; isAnswered: boolean; createdAt: string; answeredAt: string | null;
}

const CATEGORIES = ["general", "automobile", "vie", "sante", "habitation", "responsabilite", "voyage"];

export default function QuestionsPage() {
  const { isAuthenticated, user } = useAuth();
  const { toast } = useToast();
  const [questions, setQuestions] = useState<Question[]>([]);
  const [loading, setLoading] = useState(true);
  const [expanded, setExpanded] = useState<number | null>(null);
  const [form, setForm] = useState({ question: "", categorie: "general" });
  const [reponseForm, setReponseForm] = useState<{ [id: number]: string }>({});
  const [submitting, setSubmitting] = useState(false);
  const [filter, setFilter] = useState("all");

  const isProfessional = isAuthenticated && ["client", "journaliste", "bloggueur", "admin"].includes(user?.profileType || user?.role || "");

  useEffect(() => {
    apiGet<Question[]>("/questions").then(data => setQuestions(data.slice().reverse())).catch(() => {}).finally(() => setLoading(false));
  }, []);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.question.trim()) return;
    setSubmitting(true);
    try {
      const q = await apiPost<Question>("/questions", form);
      setQuestions(prev => [q, ...prev]);
      setForm({ question: "", categorie: "general" });
      toast({ title: "Question envoyée !", description: "Un professionnel vous répondra prochainement." });
    } catch (err: any) {
      toast({ variant: "destructive", title: "Erreur", description: err.message });
    } finally { setSubmitting(false); }
  }

  async function submitReponse(id: number) {
    const rep = reponseForm[id];
    if (!rep?.trim()) return;
    try {
      const updated = await apiPatch<Question>(`/questions/${id}/reponse`, { reponse: rep });
      setQuestions(prev => prev.map(q => q.id === id ? updated : q));
      setReponseForm(prev => { const n = { ...prev }; delete n[id]; return n; });
      toast({ title: "Réponse publiée !" });
    } catch (err: any) {
      toast({ variant: "destructive", title: "Erreur", description: err.message });
    }
  }

  const filtered = questions.filter(q => {
    if (filter === "answered") return q.isAnswered;
    if (filter === "unanswered") return !q.isAnswered;
    return true;
  });

  return (
    <div className="min-h-screen bg-background">
      <section className="bg-gradient-to-br from-primary/10 via-background to-blue-50 py-16">
        <div className="container mx-auto px-4">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="max-w-2xl">
            <div className="flex items-center gap-3 mb-4">
              <div className="p-2.5 bg-primary/10 rounded-xl"><HelpCircle className="w-7 h-7 text-primary" /></div>
              <h1 className="text-3xl md:text-4xl font-bold">Questions aux Professionnels</h1>
            </div>
            <p className="text-muted-foreground text-lg">
              Posez vos questions sur l'assurance au Cameroun. Nos professionnels agréés vous répondent directement.
            </p>
          </motion.div>
        </div>
      </section>

      <div className="container mx-auto px-4 py-10 max-w-4xl">
        {isAuthenticated ? (
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="mb-10">
            <Card className="border-primary/20">
              <CardHeader className="pb-3">
                <h2 className="font-semibold text-lg flex items-center gap-2">
                  <MessageCircle className="w-5 h-5 text-primary" />Poser une question
                </h2>
              </CardHeader>
              <CardContent>
                <form onSubmit={submit} className="space-y-4">
                  <Textarea placeholder="Décrivez votre question sur l'assurance au Cameroun..." rows={3}
                    value={form.question} onChange={e => setForm(prev => ({ ...prev, question: e.target.value }))} required />
                  <div className="flex gap-3 flex-wrap">
                    <select className="border border-border rounded-lg px-3 py-2 text-sm bg-background"
                      value={form.categorie} onChange={e => setForm(prev => ({ ...prev, categorie: e.target.value }))}>
                      {CATEGORIES.map(c => <option key={c} value={c}>{c.charAt(0).toUpperCase() + c.slice(1)}</option>)}
                    </select>
                    <Button type="submit" disabled={submitting} className="flex items-center gap-2">
                      <Send className="w-4 h-4" />{submitting ? "Envoi..." : "Envoyer la question"}
                    </Button>
                  </div>
                </form>
              </CardContent>
            </Card>
          </motion.div>
        ) : (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}
            className="mb-10 bg-muted/50 border border-border rounded-xl p-6 flex items-center gap-4">
            <Lock className="w-8 h-8 text-muted-foreground shrink-0" />
            <div>
              <p className="font-semibold mb-1">Connectez-vous pour poser une question</p>
              <p className="text-sm text-muted-foreground mb-3">Vous devez être inscrit pour interagir avec les professionnels.</p>
              <Link href="/connexion"><Button size="sm">Se connecter</Button></Link>
            </div>
          </motion.div>
        )}

        <div className="flex items-center gap-3 mb-6 flex-wrap">
          <span className="font-semibold">{filtered.length} question{filtered.length > 1 ? "s" : ""}</span>
          <div className="flex gap-2">
            {[["all", "Toutes"], ["answered", "Répondues"], ["unanswered", "En attente"]].map(([v, l]) => (
              <button key={v} onClick={() => setFilter(v)}
                className={`px-3 py-1 rounded-full text-sm border transition-colors ${filter === v ? "bg-primary text-primary-foreground border-primary" : "border-border hover:border-primary"}`}>
                {l}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="space-y-4">{[1,2,3].map(i => <div key={i} className="h-20 bg-muted animate-pulse rounded-xl" />)}</div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-16">
            <HelpCircle className="w-12 h-12 text-muted-foreground/40 mx-auto mb-4" />
            <p className="text-muted-foreground">Aucune question pour le moment.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {filtered.map((q, i) => (
              <motion.div key={q.id} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }}>
                <Card className={`border ${q.isAnswered ? "border-green-200" : "border-border"} hover:shadow-md transition-all`}>
                  <CardContent className="p-5">
                    <div className="flex items-start justify-between gap-4 cursor-pointer" onClick={() => setExpanded(expanded === q.id ? null : q.id)}>
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-2 flex-wrap">
                          {q.isAnswered
                            ? <Badge className="bg-green-100 text-green-700 border-green-200"><CheckCircle2 className="w-3 h-3 mr-1" />Répondue</Badge>
                            : <Badge variant="secondary">En attente</Badge>
                          }
                          <Badge variant="outline" className="text-xs">{q.categorie}</Badge>
                        </div>
                        <p className="font-medium">{q.question}</p>
                        <p className="text-xs text-muted-foreground mt-1">
                          Par {q.authorName} · {new Date(q.createdAt).toLocaleDateString("fr-FR")}
                          {q.professionalName && <span> · Assignée à <strong>{q.professionalName}</strong></span>}
                        </p>
                      </div>
                      {expanded === q.id ? <ChevronUp className="w-5 h-5 text-muted-foreground mt-1 shrink-0" /> : <ChevronDown className="w-5 h-5 text-muted-foreground mt-1 shrink-0" />}
                    </div>

                    <AnimatePresence>
                      {expanded === q.id && (
                        <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
                          {q.reponse ? (
                            <div className="mt-4 pt-4 border-t border-border">
                              <p className="text-xs font-semibold text-green-700 mb-2">Réponse du professionnel :</p>
                              <div className="bg-green-50 border border-green-100 rounded-lg p-4 text-sm whitespace-pre-wrap">{q.reponse}</div>
                              {q.answeredAt && <p className="text-xs text-muted-foreground mt-2">Répondu le {new Date(q.answeredAt).toLocaleDateString("fr-FR")}</p>}
                            </div>
                          ) : isProfessional && q.professionalName === user?.name ? (
                            <div className="mt-4 pt-4 border-t border-border space-y-2">
                              <p className="text-sm font-medium">Votre réponse :</p>
                              <Textarea placeholder="Rédigez votre réponse professionnelle..." rows={3}
                                value={reponseForm[q.id] || ""} onChange={e => setReponseForm(prev => ({ ...prev, [q.id]: e.target.value }))} />
                              <Button size="sm" onClick={() => submitReponse(q.id)} disabled={!reponseForm[q.id]?.trim()}>
                                <Send className="w-3.5 h-3.5 mr-1.5" />Publier la réponse
                              </Button>
                            </div>
                          ) : (
                            <div className="mt-4 pt-4 border-t border-border text-sm text-muted-foreground">
                              En attente de réponse...
                            </div>
                          )}
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
