import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { apiGet } from "@/hooks/use-api";
import { useAuth } from "@/hooks/use-auth";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tag, Search, Calendar, Building2, Clock, Copy, CheckCheck, AlertCircle } from "lucide-react";

interface Promo {
  id: number; titre: string; description: string; codePromo: string; reduction: string;
  dateDebut: string; dateExpiration: string; compagnieNom: string; categorieAssurance: string;
  isActive: boolean; createdAt: string;
}

const CATEGORIES = ["Toutes", "Dommages", "Personnes", "Vie", "Responsabilité", "Transport", "Santé"];

export default function Promotions() {
  const { isAuthenticated, user } = useAuth();
  const [promos, setPromos] = useState<Promo[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [cat, setCat] = useState("Toutes");
  const [copied, setCopied] = useState<number | null>(null);

  useEffect(() => {
    apiGet<Promo[]>("/promotions").then(data => setPromos(data)).catch(() => {}).finally(() => setLoading(false));
  }, []);

  const now = new Date();
  const filtered = promos.filter(p => {
    const exp = new Date(p.dateExpiration);
    const matchSearch = !search || p.titre.toLowerCase().includes(search.toLowerCase()) || p.compagnieNom.toLowerCase().includes(search.toLowerCase()) || p.categorieAssurance.toLowerCase().includes(search.toLowerCase());
    const matchCat = cat === "Toutes" || p.categorieAssurance.toLowerCase().includes(cat.toLowerCase());
    return matchSearch && matchCat && exp > now;
  });

  function daysLeft(dateStr: string) {
    const diff = new Date(dateStr).getTime() - now.getTime();
    return Math.ceil(diff / (1000 * 60 * 60 * 24));
  }

  function copyCode(id: number, code: string) {
    if (!isAuthenticated || !["client", "compagnie"].includes(user?.profileType || "")) {
      return;
    }
    navigator.clipboard.writeText(code).then(() => {
      setCopied(id);
      setTimeout(() => setCopied(null), 2000);
    });
  }

  const canCopy = isAuthenticated && ["client", "compagnie", "admin"].includes(user?.profileType || user?.role || "");

  return (
    <div className="min-h-screen bg-background">
      <section className="bg-gradient-to-br from-primary/10 via-background to-blue-50 py-16">
        <div className="container mx-auto px-4">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="max-w-2xl">
            <div className="flex items-center gap-3 mb-4">
              <div className="p-2.5 bg-primary/10 rounded-xl"><Tag className="w-7 h-7 text-primary" /></div>
              <h1 className="text-3xl md:text-4xl font-bold">Promotions Assurance</h1>
            </div>
            <p className="text-muted-foreground text-lg">
              Offres spéciales et codes promotionnels publiés par les compagnies d'assurance partenaires.
              {!canCopy && <span className="block mt-1 text-sm text-amber-600 flex items-center gap-1"><AlertCircle className="w-4 h-4 inline" /> Connectez-vous en tant que client pour utiliser les codes promo.</span>}
            </p>
          </motion.div>
        </div>
      </section>

      <div className="container mx-auto px-4 py-8">
        <div className="flex flex-col sm:flex-row gap-4 mb-8">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input className="pl-10" placeholder="Rechercher une promotion..." value={search} onChange={e => setSearch(e.target.value)} />
          </div>
          <div className="flex gap-2 flex-wrap">
            {CATEGORIES.map(c => (
              <button key={c} onClick={() => setCat(c)}
                className={`px-3 py-1.5 rounded-full text-sm font-medium border transition-colors ${cat === c ? "bg-primary text-primary-foreground border-primary" : "border-border hover:border-primary hover:text-primary"}`}>
                {c}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1,2,3,4,5,6].map(i => <div key={i} className="h-48 bg-muted animate-pulse rounded-xl" />)}
          </div>
        ) : filtered.length === 0 ? (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-center py-20">
            <Tag className="w-12 h-12 text-muted-foreground/40 mx-auto mb-4" />
            <h3 className="font-semibold text-lg mb-2">Aucune promotion disponible</h3>
            <p className="text-muted-foreground">Les compagnies n'ont pas encore publié de promotions actives.</p>
          </motion.div>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filtered.map((p, i) => {
              const days = daysLeft(p.dateExpiration);
              const urgent = days <= 7;
              return (
                <motion.div key={p.id} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}>
                  <Card className={`hover:shadow-lg transition-all duration-300 border-2 ${urgent ? "border-amber-300" : "border-border"} overflow-hidden`}>
                    <div className={`h-1.5 ${urgent ? "bg-gradient-to-r from-amber-400 to-red-500" : "bg-gradient-to-r from-primary to-blue-500"}`} />
                    <CardHeader className="pb-3">
                      <div className="flex items-start justify-between gap-2">
                        <CardTitle className="text-base leading-tight">{p.titre}</CardTitle>
                        <Badge variant="secondary" className="shrink-0 text-xs">{p.reduction}</Badge>
                      </div>
                      <div className="flex items-center gap-2 text-sm text-muted-foreground">
                        <Building2 className="w-3.5 h-3.5" />{p.compagnieNom}
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      <p className="text-sm text-muted-foreground line-clamp-2">{p.description}</p>
                      <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                        <Calendar className="w-3.5 h-3.5" />
                        Du {new Date(p.dateDebut).toLocaleDateString("fr-FR")} au {new Date(p.dateExpiration).toLocaleDateString("fr-FR")}
                      </div>
                      <div className={`flex items-center gap-1.5 text-xs font-medium ${urgent ? "text-amber-600" : "text-green-600"}`}>
                        <Clock className="w-3.5 h-3.5" />
                        {urgent ? `⚡ Expire dans ${days} jour${days > 1 ? "s" : ""}` : `${days} jours restants`}
                      </div>
                      <div className="mt-3">
                        <p className="text-xs text-muted-foreground mb-1.5">Code promo</p>
                        <div className={`flex items-center justify-between bg-muted rounded-lg px-3 py-2 border ${canCopy ? "cursor-pointer hover:border-primary transition-colors" : "opacity-60 cursor-not-allowed"}`}
                          onClick={() => copyCode(p.id, p.codePromo)}
                          title={canCopy ? "Cliquer pour copier" : "Connectez-vous en tant que client"}>
                          <span className="font-mono font-bold text-primary tracking-widest text-sm">{canCopy ? p.codePromo : "••••••••"}</span>
                          {canCopy && (copied === p.id
                            ? <CheckCheck className="w-4 h-4 text-green-500" />
                            : <Copy className="w-4 h-4 text-muted-foreground" />
                          )}
                        </div>
                      </div>
                      <Badge variant="outline" className="text-xs">{p.categorieAssurance}</Badge>
                    </CardContent>
                  </Card>
                </motion.div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
