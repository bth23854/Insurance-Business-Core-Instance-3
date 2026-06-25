import { useState } from "react";
import { motion } from "framer-motion";
import { Link } from "wouter";
import { useGetInsuranceTypes } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Shield, ShieldAlert, CheckCircle2, Search, Info, ArrowRight } from "lucide-react";

const CATEGORIES = ["tous", "Assurance-vie", "IARD", "Prévoyance", "Santé", "Transport", "Agriculture"];

export default function Assurances() {
  const { data: types = [], isLoading } = useGetInsuranceTypes();
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("tous");
  const [obligFilter, setObligFilter] = useState("tous");

  const filtered = types.filter((t) => {
    const matchSearch = !search || t.nom.toLowerCase().includes(search.toLowerCase()) || t.description?.toLowerCase().includes(search.toLowerCase());
    const matchCat = category === "tous" || t.categorie === category;
    const matchOblig = obligFilter === "tous" || (obligFilter === "obligatoire" ? t.obligatoire : !t.obligatoire);
    return matchSearch && matchCat && matchOblig;
  });

  const obligatoires = filtered.filter((t) => t.obligatoire);
  const facultatifs = filtered.filter((t) => !t.obligatoire);

  return (
    <div className="min-h-screen">
      <section className="bg-gradient-to-br from-primary/8 via-background to-blue-50/30 py-16 border-b border-border">
        <div className="container mx-auto px-4">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
            <div className="flex items-center gap-3 mb-3">
              <div className="bg-primary/10 p-3 rounded-2xl"><Shield className="w-7 h-7 text-primary" /></div>
              <h1 className="text-4xl font-bold">Types d'Assurance</h1>
            </div>
            <p className="text-muted-foreground max-w-2xl">
              Guide complet des produits d'assurance disponibles au Cameroun — obligatoires et facultatifs —
              conformément à la réglementation CIMA et au code des assurances national.
              <span className="block mt-1 text-sm font-medium text-primary">Cliquez sur une assurance pour voir les détails et les compagnies partenaires.</span>
            </p>
          </motion.div>
        </div>
      </section>

      <div className="container mx-auto px-4 py-10">
        <div className="flex flex-col sm:flex-row gap-3 mb-8 flex-wrap">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input className="pl-10" placeholder="Rechercher un type d'assurance..." value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
          <Select value={category} onValueChange={setCategory}>
            <SelectTrigger className="w-full sm:w-48"><SelectValue /></SelectTrigger>
            <SelectContent>
              {CATEGORIES.map((c) => <SelectItem key={c} value={c}>{c === "tous" ? "Toutes catégories" : c}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={obligFilter} onValueChange={setObligFilter}>
            <SelectTrigger className="w-full sm:w-48"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="tous">Tous les types</SelectItem>
              <SelectItem value="obligatoire">Obligatoires</SelectItem>
              <SelectItem value="facultatif">Facultatifs</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {obligatoires.length > 0 && (
          <div className="mb-12">
            <div className="flex items-center gap-2 mb-4">
              <ShieldAlert className="w-5 h-5 text-destructive" />
              <h2 className="text-xl font-bold">Assurances obligatoires ({obligatoires.length})</h2>
              <Badge variant="destructive" className="text-xs">Requis par la loi</Badge>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {obligatoires.map((type, i) => (
                <motion.div key={type.id} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}>
                  <Link href={`/assurances/${type.id}`}>
                    <Card className="h-full border-red-200/60 hover:border-red-400 hover:shadow-lg transition-all cursor-pointer group">
                      <CardHeader className="pb-3">
                        <div className="flex items-start justify-between gap-2">
                          <CardTitle className="text-base leading-tight group-hover:text-red-600 transition-colors">{type.nom}</CardTitle>
                          <Badge variant="destructive" className="shrink-0 text-xs">Obligatoire</Badge>
                        </div>
                        <CardDescription className="text-xs">{type.categorie}</CardDescription>
                      </CardHeader>
                      <CardContent>
                        <p className="text-sm text-muted-foreground leading-relaxed line-clamp-3">{type.description}</p>
                        <div className="flex items-center gap-1 mt-3 text-xs text-primary font-medium">
                          En savoir plus <ArrowRight className="w-3.5 h-3.5" />
                        </div>
                      </CardContent>
                    </Card>
                  </Link>
                </motion.div>
              ))}
            </div>
          </div>
        )}

        {facultatifs.length > 0 && (
          <div>
            <div className="flex items-center gap-2 mb-4">
              <CheckCircle2 className="w-5 h-5 text-green-600" />
              <h2 className="text-xl font-bold">Assurances facultatives ({facultatifs.length})</h2>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {facultatifs.map((type, i) => (
                <motion.div key={type.id} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}>
                  <Link href={`/assurances/${type.id}`}>
                    <Card className="h-full hover:shadow-lg hover:border-primary/50 transition-all cursor-pointer group">
                      <CardHeader className="pb-3">
                        <div className="flex items-start justify-between gap-2">
                          <CardTitle className="text-base leading-tight group-hover:text-primary transition-colors">{type.nom}</CardTitle>
                          <Badge variant="secondary" className="shrink-0 text-xs">Facultatif</Badge>
                        </div>
                        <CardDescription className="text-xs">{type.categorie}</CardDescription>
                      </CardHeader>
                      <CardContent>
                        <p className="text-sm text-muted-foreground leading-relaxed line-clamp-3">{type.description}</p>
                        <div className="flex items-center gap-1 mt-3 text-xs text-primary font-medium">
                          En savoir plus <ArrowRight className="w-3.5 h-3.5" />
                        </div>
                      </CardContent>
                    </Card>
                  </Link>
                </motion.div>
              ))}
            </div>
          </div>
        )}

        {filtered.length === 0 && !isLoading && (
          <div className="text-center py-20">
            <Info className="w-12 h-12 text-muted-foreground mx-auto mb-4 opacity-40" />
            <p className="text-muted-foreground">Aucun résultat pour votre recherche.</p>
          </div>
        )}
      </div>
    </div>
  );
}
