import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useGetFormations } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { BookOpen, Search, Clock, MapPin, Calendar, Award, ChevronRight, GraduationCap, Star } from "lucide-react";

const NIVEAUX = ["tous", "Débutant", "Intermédiaire", "Avancé"];

const NIVEAU_COLORS: Record<string, string> = {
  Débutant: "bg-green-100 text-green-700 border-green-200",
  Intermédiaire: "bg-blue-100 text-blue-700 border-blue-200",
  Avancé: "bg-purple-100 text-purple-700 border-purple-200",
};

function FormationSkeleton() {
  return (
    <div className="bg-card border border-border rounded-2xl overflow-hidden flex flex-col">
      <div className="p-5 flex-1 flex flex-col gap-3">
        <div className="flex justify-between">
          <Skeleton className="h-5 w-20 rounded-full" />
          <Skeleton className="h-5 w-20 rounded-full" />
        </div>
        <Skeleton className="h-6 w-full" />
        <Skeleton className="h-4 w-1/2" />
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-3/4" />
        <div className="space-y-2 pt-4 border-t border-border mt-2">
          <Skeleton className="h-4 w-28" />
          <Skeleton className="h-4 w-24" />
          <Skeleton className="h-4 w-32" />
        </div>
        <Skeleton className="h-9 w-full rounded-xl mt-2" />
      </div>
    </div>
  );
}

export default function Formations() {
  const { data: rawFormations = [], isLoading } = useGetFormations();
  const formations = rawFormations as any[];
  const [search, setSearch] = useState("");
  const [niveau, setNiveau] = useState("tous");

  const filtered = formations.filter((f) => {
    const matchSearch = !search ||
      f.titre.toLowerCase().includes(search.toLowerCase()) ||
      f.description?.toLowerCase().includes(search.toLowerCase());
    const matchNiveau = niveau === "tous" || f.niveau === niveau;
    return matchSearch && matchNiveau;
  });

  return (
    <div className="min-h-screen">
      {/* Hero */}
      <section className="relative bg-gradient-to-br from-teal-50/50 via-background to-primary/5 py-16 border-b border-border overflow-hidden">
        <div className="absolute inset-0 pointer-events-none overflow-hidden">
          {[...Array(4)].map((_, i) => (
            <motion.div
              key={i}
              className="absolute"
              style={{ right: `${5 + i * 12}%`, top: `${15 + i * 15}%` }}
              animate={{ y: [0, -10, 0], rotate: [0, 5, 0] }}
              transition={{ duration: 4 + i, repeat: Infinity, delay: i * 0.6 }}
            >
              <Star className="w-6 h-6 text-primary/10" fill="currentColor" />
            </motion.div>
          ))}
        </div>
        <div className="container mx-auto px-4 relative z-10">
          <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ type: "spring", stiffness: 200 }}>
            <div className="flex items-center gap-3 mb-3">
              <motion.div
                className="bg-primary/10 p-3 rounded-2xl"
                whileHover={{ scale: 1.1, rotate: 5 }}
                transition={{ type: "spring", stiffness: 300 }}
              >
                <GraduationCap className="w-7 h-7 text-primary" />
              </motion.div>
              <div>
                <h1 className="text-3xl md:text-4xl font-extrabold">Formations en Assurance</h1>
                <p className="text-muted-foreground mt-1 text-sm">
                  Certifications reconnues · Contexte camerounais
                </p>
              </div>
            </div>
            <p className="text-muted-foreground max-w-2xl">
              Développez vos compétences avec nos programmes de formation certifiants en assurance,
              courtage et gestion des risques adaptés au marché camerounais et à la réglementation CIMA.
            </p>
          </motion.div>

          {/* Level filter pills */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.15 }}
            className="mt-6 flex gap-2 flex-wrap"
          >
            {NIVEAUX.map((n, i) => (
              <motion.button
                key={n}
                onClick={() => setNiveau(n)}
                className={`px-4 py-1.5 rounded-full text-xs font-semibold transition-all border ${
                  niveau === n
                    ? "bg-primary text-white shadow-sm shadow-primary/30 border-primary"
                    : `border-border hover:border-primary/40 hover:text-primary text-foreground/70 bg-card ${n !== "tous" ? NIVEAU_COLORS[n]?.split(" ")[0] + "/10" : ""}`
                }`}
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                initial={{ opacity: 0, x: -8 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.05 }}
              >
                {n === "tous" ? "Tous les niveaux" : n}
              </motion.button>
            ))}
          </motion.div>
        </div>
      </section>

      <div className="container mx-auto px-4 py-10">
        {/* Search + filter */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex flex-col sm:flex-row gap-3 mb-6"
        >
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              className="pl-10 bg-card border-border/60 focus:border-primary/50"
              placeholder="Rechercher une formation..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <Select value={niveau} onValueChange={setNiveau}>
            <SelectTrigger className="w-full sm:w-48 bg-card">
              <SelectValue placeholder="Niveau" />
            </SelectTrigger>
            <SelectContent>
              {NIVEAUX.map((n) => (
                <SelectItem key={n} value={n}>{n === "tous" ? "Tous les niveaux" : n}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </motion.div>

        {!isLoading && (
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="text-sm text-muted-foreground mb-6"
          >
            {filtered.length} formation{filtered.length !== 1 ? "s" : ""} disponible{filtered.length !== 1 ? "s" : ""}
            {niveau !== "tous" && <span> · niveau <span className="text-primary font-medium">{niveau}</span></span>}
          </motion.p>
        )}

        <AnimatePresence mode="wait">
          {isLoading ? (
            <motion.div
              key="skeletons"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
            >
              {[...Array(6)].map((_, i) => <FormationSkeleton key={i} />)}
            </motion.div>
          ) : filtered.length === 0 ? (
            <motion.div
              key="empty"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="text-center py-24"
            >
              <BookOpen className="w-14 h-14 text-muted-foreground mx-auto mb-4 opacity-30" />
              <p className="text-muted-foreground text-lg font-medium">Aucune formation trouvée</p>
              <p className="text-sm text-muted-foreground/70 mt-1">Essayez d'autres critères</p>
              <Button variant="outline" className="mt-4" onClick={() => { setNiveau("tous"); setSearch(""); }}>
                Réinitialiser les filtres
              </Button>
            </motion.div>
          ) : (
            <motion.div
              key="formations"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
            >
              {filtered.map((f, i) => (
                <motion.div
                  key={f.id}
                  initial={{ opacity: 0, y: 24 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.07, type: "spring", stiffness: 200 }}
                >
                  <Card className="h-full flex flex-col hover:shadow-xl hover:shadow-primary/5 hover:-translate-y-1 hover:border-primary/30 transition-all duration-300 group border-border/60 rounded-2xl overflow-hidden">
                    {/* Color accent bar by level */}
                    <div className={`h-1.5 ${f.niveau === "Avancé" ? "bg-purple-500" : f.niveau === "Intermédiaire" ? "bg-blue-500" : "bg-green-500"}`} />
                    <CardHeader className="pb-3">
                      <div className="flex items-start justify-between gap-2 mb-2">
                        <span className={`text-xs font-semibold px-2.5 py-0.5 rounded-full border capitalize ${NIVEAU_COLORS[f.niveau] || "bg-muted text-muted-foreground border-border"}`}>
                          {f.niveau || "Tous niveaux"}
                        </span>
                        {f.certification && (
                          <motion.div
                            whileHover={{ scale: 1.05 }}
                            className="flex items-center gap-1 text-xs text-amber-600 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-full"
                          >
                            <Award className="w-3 h-3" />Certifiant
                          </motion.div>
                        )}
                      </div>
                      <CardTitle className="text-lg leading-tight group-hover:text-primary transition-colors">{f.titre}</CardTitle>
                      <CardDescription className="text-xs font-medium text-primary/70 flex items-center gap-1">
                        <GraduationCap className="w-3 h-3" />{f.organisme}
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="flex-1 flex flex-col">
                      <p className="text-sm text-muted-foreground line-clamp-3 mb-4 flex-1 leading-relaxed">{f.description}</p>
                      <div className="space-y-2 border-t border-border/60 pt-4 text-xs text-muted-foreground">
                        {f.duree && (
                          <div className="flex items-center gap-2">
                            <div className="p-1 bg-primary/10 rounded-md"><Clock className="w-3 h-3 text-primary" /></div>
                            {f.duree}
                          </div>
                        )}
                        {f.ville && (
                          <div className="flex items-center gap-2">
                            <div className="p-1 bg-primary/10 rounded-md"><MapPin className="w-3 h-3 text-primary" /></div>
                            {f.ville}
                          </div>
                        )}
                        {f.prochaineDemarrage && (
                          <div className="flex items-center gap-2">
                            <div className="p-1 bg-primary/10 rounded-md"><Calendar className="w-3 h-3 text-primary" /></div>
                            Départ : {new Date(f.prochaineDemarrage).toLocaleDateString("fr-FR")}
                          </div>
                        )}
                        {f.prixFcfa && (
                          <div className="flex items-center gap-2 font-semibold text-foreground text-sm pt-1">
                            <span className="text-primary text-base">{Number(f.prixFcfa).toLocaleString("fr-FR")} FCFA</span>
                          </div>
                        )}
                      </div>
                      {f.lienInscription ? (
                        <a href={f.lienInscription} target="_blank" rel="noopener noreferrer" className="mt-4">
                          <Button variant="outline" size="sm" className="w-full group-hover:bg-primary group-hover:text-white group-hover:border-primary transition-all">
                            S'inscrire <ChevronRight className="w-3.5 h-3.5 ml-1" />
                          </Button>
                        </a>
                      ) : (
                        <Button variant="outline" size="sm" className="mt-4 w-full group-hover:bg-primary group-hover:text-white group-hover:border-primary transition-all">
                          En savoir plus <ChevronRight className="w-3.5 h-3.5 ml-1" />
                        </Button>
                      )}
                    </CardContent>
                  </Card>
                </motion.div>
              ))}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
