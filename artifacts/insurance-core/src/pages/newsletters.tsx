import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { useAuth } from "@/hooks/use-auth";
import { useToast } from "@/hooks/use-toast";
import { apiGet, apiPost } from "@/hooks/use-api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Mail, Send, CheckCircle2, BookOpen, Calendar } from "lucide-react";

interface Edition {
  id: number; title: string; excerpt?: string; authorName: string; sentAt: string;
}

export default function Newsletters() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [editions, setEditions] = useState<Edition[]>([]);
  const [loading, setLoading] = useState(true);
  const [email, setEmail] = useState(user?.email || "");
  const [name, setName] = useState(user?.name || "");
  const [subscribed, setSubscribed] = useState(false);
  const [subscribing, setSubscribing] = useState(false);

  useEffect(() => {
    apiGet<Edition[]>("/newsletters/editions")
      .then(setEditions).catch(() => setEditions([]))
      .finally(() => setLoading(false));
  }, []);

  async function subscribe(e: React.FormEvent) {
    e.preventDefault();
    if (!email) return;
    setSubscribing(true);
    try {
      await apiPost("/newsletters/subscribe", { email, name });
      setSubscribed(true);
      toast({ title: "Inscription réussie !", description: "Vous recevrez nos prochaines newsletters." });
    } catch (err: any) {
      toast({ variant: "destructive", title: "Erreur", description: err.message });
    } finally { setSubscribing(false); }
  }

  return (
    <div className="min-h-screen">
      {/* Hero */}
      <section className="bg-gradient-to-br from-primary/10 via-background to-blue-50/30 py-20">
        <div className="container mx-auto px-4 text-center">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
            <div className="w-16 h-16 bg-primary/10 rounded-2xl flex items-center justify-center mx-auto mb-6">
              <Mail className="w-8 h-8 text-primary" />
            </div>
            <h1 className="text-4xl font-bold mb-4">Newsletter InsuranceCore</h1>
            <p className="text-lg text-muted-foreground max-w-xl mx-auto">
              Restez informé des actualités de l'assurance au Cameroun, des nouvelles réglementations
              CIMA et des opportunités du secteur — directement dans votre boîte mail.
            </p>
          </motion.div>

          {/* Subscribe form */}
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}
            className="max-w-md mx-auto mt-10">
            {subscribed ? (
              <div className="bg-green-50 border border-green-200 rounded-2xl p-6 text-center">
                <CheckCircle2 className="w-10 h-10 text-green-500 mx-auto mb-3" />
                <p className="font-bold text-green-800">Merci pour votre inscription !</p>
                <p className="text-sm text-green-600 mt-1">Vous recevrez notre prochaine édition dès qu'elle sera disponible.</p>
              </div>
            ) : (
              <form onSubmit={subscribe} className="bg-card border border-border rounded-2xl p-6 shadow-lg">
                <h3 className="font-bold text-lg mb-4">S'abonner gratuitement</h3>
                <div className="space-y-3">
                  <Input placeholder="Votre prénom / nom" value={name} onChange={(e) => setName(e.target.value)} />
                  <Input type="email" placeholder="Votre adresse email *" value={email} onChange={(e) => setEmail(e.target.value)} required />
                  <Button type="submit" className="w-full" disabled={subscribing}>
                    <Send className="w-4 h-4 mr-2" />
                    {subscribing ? "Inscription..." : "S'abonner à la newsletter"}
                  </Button>
                </div>
                <p className="text-xs text-muted-foreground mt-3 text-center">
                  Pas de spam. Désinscription à tout moment.
                </p>
              </form>
            )}
          </motion.div>
        </div>
      </section>

      {/* Editions */}
      <section className="container mx-auto px-4 py-16 max-w-4xl">
        <h2 className="text-2xl font-bold mb-8 flex items-center gap-3">
          <BookOpen className="w-6 h-6 text-primary" /> Éditions précédentes
        </h2>
        {loading ? (
          <div className="text-center text-muted-foreground py-10">Chargement...</div>
        ) : editions.length === 0 ? (
          <div className="text-center py-16 text-muted-foreground">
            <Mail className="w-12 h-12 mx-auto mb-4 opacity-30" />
            <p>Aucune édition publiée pour l'instant.</p>
            <p className="text-sm mt-1">Abonnez-vous pour recevoir la première !</p>
          </div>
        ) : (
          <div className="grid gap-4">
            {editions.map((ed, i) => (
              <motion.div key={ed.id} initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}
                className="bg-card border border-border rounded-xl p-5 hover:border-primary/40 hover:shadow-md transition-all">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <h3 className="font-bold text-lg mb-1">{ed.title}</h3>
                    {ed.excerpt && <p className="text-muted-foreground text-sm line-clamp-2">{ed.excerpt}</p>}
                    <div className="flex items-center gap-3 mt-3 text-xs text-muted-foreground">
                      <span>Par {ed.authorName}</span>
                      <span className="flex items-center gap-1"><Calendar className="w-3 h-3" />{new Date(ed.sentAt).toLocaleDateString("fr-FR")}</span>
                    </div>
                  </div>
                  <Button variant="outline" size="sm" className="shrink-0">Lire</Button>
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
