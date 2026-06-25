import { useState, useEffect } from "react";
import { useRoute } from "wouter";
import { motion } from "framer-motion";
import { apiGet } from "@/hooks/use-api";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Shield, Building2, Tag, ArrowLeft, AlertCircle, CheckCircle2 } from "lucide-react";
import { Link } from "wouter";
import { SubscribeCompanyModal } from "@/components/subscribe-company-modal";
import { useAuth } from "@/hooks/use-auth";

interface InsuranceType {
  id: number; nom: string; description: string; categorie: string;
  obligatoire: boolean; avantages?: string[]; documents?: string[];
}

interface Company { id: number; nom: string; email: string; telephone?: string; adresse?: string; categorie: string; ville?: string; description?: string; siteWeb?: string; }
interface Promo { id: number; titre: string; reduction: string; dateExpiration: string; compagnieNom: string; codePromo: string; }

export default function AssuranceDetail() {
  const [, params] = useRoute("/assurances/:id");
  const id = params?.id ? parseInt(params.id) : null;
  const [type, setType] = useState<InsuranceType | null>(null);
  const [companies, setCompanies] = useState<Company[]>([]);
  const [promos, setPromos] = useState<Promo[]>([]);
  const [loading, setLoading] = useState(true);
  const [subscribeCompany, setSubscribeCompany] = useState<Company | null>(null);
  const [subscribeOpen, setSubscribeOpen] = useState(false);
  const { isAuthenticated } = useAuth();

  useEffect(() => {
    if (!id) return;
    Promise.all([
      apiGet<InsuranceType[]>("/insurance-types"),
      apiGet<Company[]>("/companies"),
      apiGet<Promo[]>("/promotions"),
    ]).then(([types, comps, proms]) => {
      const found = types.find(t => t.id === id);
      setType(found || null);
      if (found) {
        const linked = comps.filter(c =>
          c.categorie.toLowerCase().includes(found.categorie.toLowerCase()) ||
          found.categorie.toLowerCase().includes(c.categorie.toLowerCase())
        );
        setCompanies(linked.length > 0 ? linked : comps);
        const now = new Date();
        setPromos(proms.filter(p => {
          return p.compagnieNom && new Date(p.dateExpiration) > now;
        }));
      }
    }).catch(() => {}).finally(() => setLoading(false));
  }, [id]);

  if (loading) return (
    <div className="container mx-auto px-4 py-20 text-center">
      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto" />
    </div>
  );

  if (!type) return (
    <div className="container mx-auto px-4 py-20 text-center">
      <p className="text-muted-foreground">Type d'assurance introuvable.</p>
      <Link href="/assurances"><Button variant="outline" className="mt-4"><ArrowLeft className="w-4 h-4 mr-2" />Retour</Button></Link>
    </div>
  );

  return (
    <div className="min-h-screen bg-background">
      <section className={`py-16 ${type.obligatoire ? "bg-gradient-to-br from-red-50 to-background" : "bg-gradient-to-br from-primary/5 to-background"}`}>
        <div className="container mx-auto px-4">
          <Link href="/assurances">
            <Button variant="ghost" size="sm" className="mb-6 text-muted-foreground hover:text-foreground">
              <ArrowLeft className="w-4 h-4 mr-2" />Retour aux assurances
            </Button>
          </Link>
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="max-w-3xl">
            <div className="flex items-center gap-3 mb-4 flex-wrap">
              <Badge className={type.obligatoire ? "bg-red-100 text-red-700 border-red-200" : "bg-blue-100 text-blue-700 border-blue-200"}>
                {type.obligatoire ? <><AlertCircle className="w-3.5 h-3.5 mr-1" />Obligatoire</> : <><CheckCircle2 className="w-3.5 h-3.5 mr-1" />Facultatif</>}
              </Badge>
              <Badge variant="outline">{type.categorie}</Badge>
            </div>
            <h1 className="text-3xl md:text-4xl font-bold mb-4">{type.nom}</h1>
            <div className="prose prose-sm max-w-none">
              <p className="text-lg text-muted-foreground leading-relaxed whitespace-pre-wrap">{type.description}</p>
            </div>
          </motion.div>
        </div>
      </section>

      <div className="container mx-auto px-4 py-10">
        <div className="grid lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-8">
            {type.avantages && type.avantages.length > 0 && (
              <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
                <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
                  <CheckCircle2 className="w-5 h-5 text-green-600" />Ce que couvre cette assurance
                </h2>
                <div className="space-y-2">
                  {type.avantages.map((a, i) => (
                    <div key={i} className="flex items-start gap-3 p-3 bg-green-50 rounded-lg border border-green-100">
                      <CheckCircle2 className="w-4 h-4 text-green-600 mt-0.5 shrink-0" />
                      <span className="text-sm">{a}</span>
                    </div>
                  ))}
                </div>
              </motion.div>
            )}

            {type.documents && type.documents.length > 0 && (
              <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}>
                <h2 className="text-xl font-bold mb-4">Documents nécessaires</h2>
                <ul className="space-y-2">
                  {type.documents.map((d, i) => (
                    <li key={i} className="flex items-center gap-2 text-sm text-muted-foreground">
                      <span className="w-5 h-5 bg-primary/10 text-primary rounded-full flex items-center justify-center text-xs font-bold shrink-0">{i+1}</span>
                      {d}
                    </li>
                  ))}
                </ul>
              </motion.div>
            )}

            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
              <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
                <Building2 className="w-5 h-5 text-primary" />Compagnies proposant cette assurance
              </h2>
              <div className="grid sm:grid-cols-2 gap-4">
                {companies.map(c => (
                  <Card key={c.id} className="hover:shadow-md transition-shadow">
                    <CardHeader className="pb-2">
                      <CardTitle className="text-base">{c.nom}</CardTitle>
                      {c.categorie && <p className="text-xs text-muted-foreground">{c.categorie}</p>}
                    </CardHeader>
                    <CardContent className="text-sm space-y-1 text-muted-foreground">
                      {c.adresse && <p>{c.adresse}</p>}
                      {c.email && <p className="text-primary">{c.email}</p>}
                      {c.telephone && <p>{c.telephone}</p>}
                    </CardContent>
                    {isAuthenticated && (
                      <div className="px-6 pb-4">
                        <Button
                          variant="outline"
                          size="sm"
                          className="w-full text-xs"
                          onClick={() => { setSubscribeCompany(c); setSubscribeOpen(true); }}
                        >
                          Souscrire à cette compagnie
                        </Button>
                      </div>
                    )}
                  </Card>
                ))}
              </div>
            </motion.div>
          </div>

          <div className="space-y-6">
            {promos.length > 0 && (
              <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.3 }}>
                <h3 className="font-semibold mb-3 flex items-center gap-2"><Tag className="w-4 h-4 text-primary" />Promotions actives</h3>
                <div className="space-y-3">
                  {promos.slice(0, 3).map(p => (
                    <div key={p.id} className="border border-border rounded-xl p-4 bg-card hover:shadow-sm transition-shadow">
                      <div className="flex items-center justify-between mb-1">
                        <p className="font-medium text-sm">{p.titre}</p>
                        <Badge variant="secondary">{p.reduction}</Badge>
                      </div>
                      <p className="text-xs text-muted-foreground mb-2">{p.compagnieNom}</p>
                      <p className="text-xs text-muted-foreground">Expire le {new Date(p.dateExpiration).toLocaleDateString("fr-FR")}</p>
                    </div>
                  ))}
                  <Link href="/promotions">
                    <Button variant="outline" className="w-full" size="sm">Voir toutes les promotions</Button>
                  </Link>
                </div>
              </motion.div>
            )}

            <Card className="bg-primary text-primary-foreground">
              <CardContent className="pt-6">
                <Shield className="w-8 h-8 mb-3 opacity-80" />
                <h3 className="font-bold mb-2">Trouver un courtier</h3>
                <p className="text-sm opacity-80 mb-4">Consultez nos 123 courtiers agréés MINFI 2026 pour cette assurance.</p>
                <Link href="/courtiers">
                  <Button variant="secondary" size="sm" className="w-full">Voir les courtiers</Button>
                </Link>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>

      {subscribeCompany && (
        <SubscribeCompanyModal
          company={subscribeCompany}
          open={subscribeOpen}
          onOpenChange={setSubscribeOpen}
        />
      )}
    </div>
  );
}
