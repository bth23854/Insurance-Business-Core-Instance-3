import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/use-auth";
import { apiGet, apiPost } from "@/hooks/use-api";
import { Shield, CheckCircle2, Building2, Search } from "lucide-react";

interface Company {
  id: number;
  nom: string;
  categorie: string;
  ville?: string;
  description?: string;
}

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: (company: Company) => void;
}

const CATEGORIES = ["Vie", "Auto", "Santé", "Habitation", "Agricole", "Responsabilité civile", "Voyage", "Scolaire", "Multi", "Toutes"];

export function UpgradeAssureModal({ open, onOpenChange, onSuccess }: Props) {
  const { user, updateUser } = useAuth();
  const { toast } = useToast();
  const [companies, setCompanies] = useState<Company[]>([]);
  const [filtered, setFiltered] = useState<Company[]>([]);
  const [selectedCategory, setSelectedCategory] = useState("Toutes");
  const [search, setSearch] = useState("");
  const [selectedCompany, setSelectedCompany] = useState<Company | null>(null);
  const [category, setCategory] = useState("");
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);

  useEffect(() => {
    if (open) {
      setLoading(true);
      apiGet<Company[]>("/companies").then(data => {
        setCompanies(data);
        setFiltered(data);
      }).catch(() => {}).finally(() => setLoading(false));
    }
  }, [open]);

  useEffect(() => {
    let result = companies;
    if (selectedCategory !== "Toutes") {
      result = result.filter(c => c.categorie === selectedCategory);
    }
    if (search) {
      result = result.filter(c => c.nom.toLowerCase().includes(search.toLowerCase()));
    }
    setFiltered(result);
  }, [companies, selectedCategory, search]);

  async function handleSubmit() {
    if (!selectedCompany || !category) {
      toast({ variant: "destructive", title: "Veuillez choisir une compagnie et une catégorie" });
      return;
    }
    setSubmitting(true);
    try {
      await apiPost("/subscriptions", {
        companyId: selectedCompany.id,
        companyName: selectedCompany.nom,
        category,
      });
      updateUser({
        insuranceCompanyId: selectedCompany.id,
        insuranceCompanyName: selectedCompany.nom,
        insuranceStatus: "pending",
      });
      setDone(true);
      onSuccess?.(selectedCompany);
      toast({ title: "Demande soumise !", description: "La compagnie va examiner votre profil." });
    } catch (e: any) {
      toast({ variant: "destructive", title: "Erreur", description: e.message });
    } finally {
      setSubmitting(false);
    }
  }

  function handleClose() {
    setDone(false);
    setSelectedCompany(null);
    setCategory("");
    setSearch("");
    setSelectedCategory("Toutes");
    onOpenChange(false);
  }

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-w-lg max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Shield className="w-5 h-5 text-primary" />
            Upgrade — Devenir Assuré
          </DialogTitle>
        </DialogHeader>

        <AnimatePresence mode="wait">
          {done ? (
            <motion.div key="done" initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} className="text-center py-6">
              <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <CheckCircle2 className="w-8 h-8 text-green-500" />
              </div>
              <h3 className="font-bold text-lg mb-2">Demande envoyée !</h3>
              <p className="text-sm text-muted-foreground mb-4">
                Votre demande de souscription à <strong>{selectedCompany?.nom}</strong> est en cours d'examen.
                Une fois validée, les menus "Mes devis" et "Mes promotions souscrites" apparaîtront dans votre tableau de bord.
              </p>
              <Button onClick={handleClose} className="w-full">Fermer</Button>
            </motion.div>
          ) : (
            <motion.div key="form" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-4 mt-2">
              {/* Filtres */}
              <div>
                <Label className="text-xs text-muted-foreground mb-2 block">Filtrer par catégorie</Label>
                <div className="flex flex-wrap gap-1.5">
                  {CATEGORIES.map(cat => (
                    <button
                      key={cat}
                      onClick={() => setSelectedCategory(cat)}
                      className={`px-2.5 py-1 text-xs rounded-full border transition-all ${
                        selectedCategory === cat
                          ? "bg-primary text-white border-primary"
                          : "border-border hover:border-primary/40"
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              </div>

              {/* Recherche */}
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  className="pl-9"
                  placeholder="Rechercher une compagnie..."
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                />
              </div>

              {/* Liste compagnies */}
              <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                {loading ? (
                  <p className="text-center text-muted-foreground text-sm py-4">Chargement...</p>
                ) : filtered.length === 0 ? (
                  <p className="text-center text-muted-foreground text-sm py-4">Aucune compagnie trouvée</p>
                ) : filtered.map(company => (
                  <button
                    key={company.id}
                    onClick={() => { setSelectedCompany(company); setCategory(company.categorie || ""); }}
                    className={`w-full text-left p-3 rounded-xl border-2 transition-all ${
                      selectedCompany?.id === company.id
                        ? "border-primary bg-primary/5"
                        : "border-border hover:border-primary/30"
                    }`}
                  >
                    <div className="flex items-start gap-2">
                      <Building2 className="w-4 h-4 text-muted-foreground shrink-0 mt-0.5" />
                      <div>
                        <p className="font-medium text-sm">{company.nom}</p>
                        <p className="text-xs text-muted-foreground">{company.categorie}{company.ville ? ` · ${company.ville}` : ""}</p>
                      </div>
                    </div>
                  </button>
                ))}
              </div>

              {/* Catégorie souhaitée */}
              {selectedCompany && (
                <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
                  <Label>Catégorie d'assurance souhaitée *</Label>
                  <select
                    className="w-full mt-1.5 border border-border rounded-lg px-3 py-2 text-sm bg-background"
                    value={category}
                    onChange={e => setCategory(e.target.value)}
                  >
                    <option value="">Choisir...</option>
                    {["Vie", "Auto", "Santé", "Habitation", "Agricole", "Responsabilité civile", "Voyage", "Scolaire"].map(c => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </motion.div>
              )}

              <div className="flex gap-3 pt-2">
                <Button variant="outline" onClick={handleClose} className="flex-1">Annuler</Button>
                <Button
                  onClick={handleSubmit}
                  disabled={submitting || !selectedCompany || !category}
                  className="flex-1"
                >
                  {submitting ? "Envoi..." : "Soumettre la demande"}
                </Button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </DialogContent>
    </Dialog>
  );
}
