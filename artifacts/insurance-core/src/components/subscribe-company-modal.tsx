import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useAuth } from "@/hooks/use-auth";
import { useToast } from "@/hooks/use-toast";
import { apiPost } from "@/hooks/use-api";
import { Shield, CheckCircle2, Building2 } from "lucide-react";

interface Company {
  id: number;
  nom: string;
  categorie: string;
  ville?: string;
  description?: string;
}

interface Props {
  company: Company;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: () => void;
}

const CATEGORIES_ASSURANCE = [
  "Vie", "Auto", "Santé", "Habitation", "Agricole",
  "Responsabilité civile", "Voyage", "Scolaire", "Multi",
];

export function SubscribeCompanyModal({ company, open, onOpenChange, onSuccess }: Props) {
  const { user } = useAuth();
  const { toast } = useToast();
  const [category, setCategory] = useState(company.categorie || "");
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);

  async function handleSubmit() {
    if (!category) {
      toast({ variant: "destructive", title: "Choisissez une catégorie d'assurance" });
      return;
    }
    setSubmitting(true);
    try {
      await apiPost("/subscriptions", {
        companyId: company.id,
        companyName: company.nom,
        category,
      });
      setDone(true);
      onSuccess?.();
      toast({ title: "Souscription envoyée !", description: "La compagnie examinera votre demande." });
    } catch (e: any) {
      toast({ variant: "destructive", title: "Erreur", description: e.message });
    } finally {
      setSubmitting(false);
    }
  }

  function handleClose() {
    setDone(false);
    setCategory(company.categorie || "");
    onOpenChange(false);
  }

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Building2 className="w-5 h-5 text-primary" />
            Souscrire à {company.nom}
          </DialogTitle>
        </DialogHeader>

        <AnimatePresence mode="wait">
          {done ? (
            <motion.div
              key="done"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              className="text-center py-6"
            >
              <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <CheckCircle2 className="w-8 h-8 text-green-500" />
              </div>
              <h3 className="font-bold text-lg mb-2">Demande envoyée !</h3>
              <p className="text-sm text-muted-foreground mb-4">
                Votre demande de souscription à <strong>{company.nom}</strong> est en cours d'examen.
                Vous recevrez une notification dès qu'elle sera traitée.
              </p>
              <Button onClick={handleClose} className="w-full">Fermer</Button>
            </motion.div>
          ) : (
            <motion.div key="form" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-4 mt-2">
              <div className="bg-muted/30 rounded-xl p-3 text-sm">
                <p className="font-medium">{company.nom}</p>
                {company.ville && <p className="text-muted-foreground text-xs">{company.ville}</p>}
                {company.description && (
                  <p className="text-muted-foreground text-xs mt-1 line-clamp-2">{company.description}</p>
                )}
              </div>

              <div>
                <Label>Catégorie d'assurance souhaitée *</Label>
                <select
                  className="w-full mt-1.5 border border-border rounded-lg px-3 py-2 text-sm bg-background focus:ring-2 focus:ring-primary/20"
                  value={category}
                  onChange={e => setCategory(e.target.value)}
                >
                  <option value="">Choisir une catégorie...</option>
                  {CATEGORIES_ASSURANCE.map(c => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>

              <div className="bg-blue-50 border border-blue-100 rounded-lg p-3 text-xs text-blue-700">
                <Shield className="w-3.5 h-3.5 inline mr-1" />
                En soumettant, vous acceptez que {company.nom} examine votre profil.
                Vos documents précédemment uploadés seront accessibles à la compagnie.
              </div>

              <div className="flex gap-3">
                <Button variant="outline" onClick={handleClose} className="flex-1">Annuler</Button>
                <Button
                  onClick={handleSubmit}
                  disabled={submitting || !category}
                  className="flex-1"
                >
                  {submitting ? "Envoi..." : "Souscrire"}
                </Button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </DialogContent>
    </Dialog>
  );
}
