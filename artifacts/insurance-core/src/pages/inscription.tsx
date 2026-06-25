import { useState, useRef } from "react";
import { Link, useLocation } from "wouter";
import { motion, AnimatePresence } from "framer-motion";
import { useAuth } from "@/hooks/use-auth";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Shield, User, Users, Newspaper, School, Building2, Upload,
  FileText, CheckCircle2, ArrowRight, ArrowLeft, ChevronRight
} from "lucide-react";

const PROFILES = [
  {
    id: "client",
    label: "Client / Particulier",
    icon: User,
    color: "bg-blue-500",
    description: "Particulier cherchant des informations ou des offres d'assurance",
    documents: [
      { key: "cni", label: "Carte Nationale d'Identité (CNI) — Recto/verso (PDF ou image)", required: true },
    ],
  },
  {
    id: "participant",
    label: "Professionnel",
    icon: Users,
    color: "bg-green-500",
    description: "Professionnel de l'assurance, participant aux formations et événements",
    documents: [
      { key: "cni", label: "Pièce d'identité (CNI ou Passeport)", required: true },
    ],
  },
  {
    id: "bloggueur",
    label: "Blogueur",
    icon: Newspaper,
    color: "bg-purple-500",
    description: "Rédacteur de contenu sur l'assurance au Cameroun",
    documents: [
      { key: "cni", label: "Pièce d'identité (CNI ou Passeport)", required: true },
      { key: "portfolio", label: "Portfolio / Exemples d'articles (PDF)", required: true },
    ],
  },
  {
    id: "journaliste",
    label: "Journaliste",
    icon: Newspaper,
    color: "bg-orange-500",
    description: "Journaliste accrédité couvrant le secteur des assurances",
    documents: [
      { key: "carte_presse", label: "Carte de presse officielle (PDF)", required: true },
      { key: "cni", label: "Pièce d'identité (CNI ou Passeport)", required: true },
      { key: "lettre_redaction", label: "Lettre de la rédaction (PDF)", required: false },
    ],
  },
  {
    id: "ecole",
    label: "École / Institut",
    icon: School,
    color: "bg-teal-500",
    description: "Établissement de formation en assurance et finance",
    documents: [
      { key: "acte_creation", label: "Acte de création / Décret (PDF)", required: true },
      { key: "agrement_ministeriel", label: "Agrément Ministériel (PDF)", required: true },
      { key: "liste_enseignants", label: "Liste des enseignants qualifiés (PDF)", required: true },
      { key: "programme_formation", label: "Programme de formation (PDF)", required: false },
    ],
  },
  {
    id: "compagnie",
    label: "Compagnie / Entreprise",
    icon: Building2,
    color: "bg-red-500",
    description: "Compagnie d'assurance, courtier ou entreprise du secteur",
    documents: [
      { key: "registre_commerce", label: "Registre de Commerce (RCCM) (PDF)", required: true },
      { key: "agrement_cima", label: "Agrément CIMA / MINFI (PDF)", required: true },
      { key: "statuts", label: "Statuts de la société (PDF)", required: true },
      { key: "attestation_bancaire", label: "Attestation bancaire (PDF)", required: true },
    ],
  },
];

export default function Inscription() {
  const [, setLocation] = useLocation();
  const { login } = useAuth();
  const { toast } = useToast();
  const [step, setStep] = useState<"profile" | "info" | "docs" | "done">("profile");
  const [selectedProfile, setSelectedProfile] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [uploadedDocs, setUploadedDocs] = useState<Record<string, File>>({});
  const [userId, setUserId] = useState<number | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [form, setForm] = useState({
    name: "", email: "", password: "", confirmPassword: "",
    telephone: "", ville: "", organisation: "", categorieAssurance: "",
  });

  const isPhoneValid = !form.telephone || /^(\+237|237)?[62][0-9]{8}$/.test(form.telephone.replace(/[\s\-\.]/g, ""));

  const profile = PROFILES.find((p) => p.id === selectedProfile);

  async function handleRegister() {
    if (form.password !== form.confirmPassword) {
      toast({ variant: "destructive", title: "Erreur", description: "Mots de passe différents" });
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: form.name,
          email: form.email,
          password: form.password,
          profileType: selectedProfile,
          telephone: form.telephone,
          ville: form.ville,
          organisation: form.organisation,
          categorieAssurance: form.categorieAssurance,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Erreur inscription");
      setUserId(data.user.id);
      setToken(data.token);
      login(data.token, data.user);
      if (profile && profile.documents.length > 0) {
        setStep("docs");
      } else {
        setStep("done");
      }
    } catch (e: any) {
      toast({ variant: "destructive", title: "Erreur", description: e.message });
    } finally {
      setLoading(false);
    }
  }

  async function handleDocUpload() {
    if (!token) { setStep("done"); return; }
    setLoading(true);
    try {
      for (const [docType, file] of Object.entries(uploadedDocs)) {
        const fd = new FormData();
        fd.append("document", file);
        fd.append("docType", docType);
        await fetch("/api/documents/upload", {
          method: "POST",
          headers: { Authorization: `Bearer ${token}` },
          body: fd,
        });
      }
      setStep("done");
    } catch {
      toast({ variant: "destructive", title: "Erreur", description: "Erreur lors de l'upload des documents" });
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary/5 via-background to-blue-50/30 flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-2xl">
        {/* Header */}
        <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} className="text-center mb-8">
          <div className="flex items-center justify-center gap-2 mb-3">
            <Shield className="w-8 h-8 text-primary" />
            <span className="text-2xl font-bold bg-gradient-to-r from-primary to-blue-500 bg-clip-text text-transparent">
              InsuranceCore
            </span>
          </div>
          <h1 className="text-3xl font-bold mb-1">Créer un compte</h1>
          <p className="text-muted-foreground">Rejoignez la plateforme professionnelle de l'assurance au Cameroun</p>
        </motion.div>

        {/* Steps indicator */}
        <div className="flex items-center justify-center gap-2 mb-8">
          {[["profile", "Profil"], ["info", "Infos"], ["docs", "Docs"], ["done", "Fin"]].map(([s, label], i) => (
            <div key={s} className="flex items-center gap-2">
              <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold transition-all ${step === s ? "bg-primary text-white scale-110" : ["profile","info","docs","done"].indexOf(step) > i ? "bg-green-500 text-white" : "bg-muted text-muted-foreground"}`}>
                {["profile","info","docs","done"].indexOf(step) > i ? <CheckCircle2 className="w-4 h-4" /> : i + 1}
              </div>
              <span className={`text-xs font-medium hidden sm:block ${step === s ? "text-primary" : "text-muted-foreground"}`}>{label}</span>
              {i < 3 && <ChevronRight className="w-3 h-3 text-muted-foreground" />}
            </div>
          ))}
        </div>

        <AnimatePresence mode="wait">
          {/* STEP 1: Choix du profil */}
          {step === "profile" && (
            <motion.div key="profile" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}>
              <div className="bg-card border border-border rounded-2xl p-6 shadow-lg">
                <h2 className="text-xl font-bold mb-2">Choisissez votre profil</h2>
                <p className="text-sm text-muted-foreground mb-6">Votre profil détermine vos accès et les documents requis</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {PROFILES.map((p) => (
                    <motion.button
                      key={p.id}
                      onClick={() => setSelectedProfile(p.id)}
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      className={`text-left p-4 rounded-xl border-2 transition-all ${selectedProfile === p.id ? "border-primary bg-primary/5 shadow-md" : "border-border hover:border-primary/40 hover:bg-muted/40"}`}
                    >
                      <div className="flex items-start gap-3">
                        <div className={`${p.color} p-2 rounded-lg text-white shrink-0`}>
                          <p.icon className="w-5 h-5" />
                        </div>
                        <div>
                          <p className="font-semibold text-sm">{p.label}</p>
                          <p className="text-xs text-muted-foreground mt-0.5 leading-relaxed">{p.description}</p>
                          {p.documents.length > 0 && (
                            <p className="text-xs text-primary mt-2 flex items-center gap-1">
                              <FileText className="w-3 h-3" />
                              {p.documents.length} document{p.documents.length > 1 ? "s" : ""} requis
                            </p>
                          )}
                        </div>
                      </div>
                    </motion.button>
                  ))}
                </div>
                <Button
                  className="w-full mt-6"
                  disabled={!selectedProfile}
                  onClick={() => setStep("info")}
                >
                  Continuer <ArrowRight className="w-4 h-4 ml-2" />
                </Button>
                <p className="text-center text-sm text-muted-foreground mt-4">
                  Déjà inscrit ? <Link href="/connexion" className="text-primary hover:underline">Se connecter</Link>
                </p>
              </div>
            </motion.div>
          )}

          {/* STEP 2: Infos personnelles */}
          {step === "info" && (
            <motion.div key="info" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}>
              <div className="bg-card border border-border rounded-2xl p-6 shadow-lg">
                <div className="flex items-center gap-3 mb-6">
                  {profile && (
                    <div className={`${profile.color} p-2.5 rounded-xl text-white`}>
                      <profile.icon className="w-5 h-5" />
                    </div>
                  )}
                  <div>
                    <h2 className="text-xl font-bold">Vos informations</h2>
                    <p className="text-sm text-muted-foreground">Profil : <span className="text-primary font-medium">{profile?.label}</span></p>
                  </div>
                </div>
                <div className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <Label>Nom complet *</Label>
                      <Input className="mt-1.5" placeholder="Jean Dupont" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
                    </div>
                    <div>
                      <Label>Téléphone</Label>
                      <Input className={`mt-1.5 ${!isPhoneValid ? "border-destructive focus-visible:ring-destructive" : ""}`} placeholder="+237 6XX XXX XXX" value={form.telephone} onChange={(e) => setForm({ ...form, telephone: e.target.value })} />
                      {!isPhoneValid && <p className="text-xs text-destructive mt-1">Format camerounais requis (ex: 6XX XXX XXX)</p>}
                    </div>
                  </div>
                  <div>
                    <Label>Email *</Label>
                    <Input className="mt-1.5" type="email" placeholder="jean@exemple.cm" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
                  </div>
                  {["ecole", "compagnie", "journaliste", "bloggueur"].includes(selectedProfile || "") && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className={selectedProfile !== "compagnie" ? "col-span-2" : ""}>
                        <Label>{selectedProfile === "ecole" ? "Nom de l'établissement" : selectedProfile === "compagnie" ? "Nom de l'entreprise" : "Organisation / Rédaction"}</Label>
                        <Input className="mt-1.5" placeholder="Nom de votre organisation" value={form.organisation} onChange={(e) => setForm({ ...form, organisation: e.target.value })} />
                      </div>
                      {selectedProfile === "compagnie" && (
                        <div>
                          <Label>Catégorie d'assurance *</Label>
                          <select
                            className="w-full mt-1.5 border border-border rounded-lg px-3 py-2 text-sm bg-background focus:ring-2 focus:ring-primary/20"
                            value={form.categorieAssurance}
                            onChange={(e) => setForm({ ...form, categorieAssurance: e.target.value })}
                          >
                            <option value="">Sélectionnez une catégorie...</option>
                            {["Vie", "Auto", "Santé", "Habitation", "Agricole", "Responsabilité civile", "Voyage", "Scolaire", "Multi"].map(c => (
                              <option key={c} value={c}>{c}</option>
                            ))}
                          </select>
                        </div>
                      )}
                    </div>
                  )}
                  <div>
                    <Label>Ville</Label>
                    <Input className="mt-1.5" placeholder="Douala, Yaoundé..." value={form.ville} onChange={(e) => setForm({ ...form, ville: e.target.value })} />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <Label>Mot de passe *</Label>
                      <Input className="mt-1.5" type="password" placeholder="••••••••" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
                    </div>
                    <div>
                      <Label>Confirmer le mot de passe *</Label>
                      <Input className="mt-1.5" type="password" placeholder="••••••••" value={form.confirmPassword} onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })} />
                    </div>
                  </div>
                </div>
                <div className="flex gap-3 mt-6">
                  <Button variant="outline" onClick={() => setStep("profile")}>
                    <ArrowLeft className="w-4 h-4 mr-2" /> Retour
                  </Button>
                  <Button
                    className="flex-1"
                    disabled={!form.name || !form.email || !form.password || loading || !isPhoneValid || (selectedProfile === "compagnie" && !form.categorieAssurance)}
                    onClick={handleRegister}
                  >
                    {loading ? "Inscription..." : "Créer mon compte"} <ArrowRight className="w-4 h-4 ml-2" />
                  </Button>
                </div>
              </div>
            </motion.div>
          )}

          {/* STEP 3: Documents */}
          {step === "docs" && (
            <motion.div key="docs" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}>
              <div className="bg-card border border-border rounded-2xl p-6 shadow-lg">
                <h2 className="text-xl font-bold mb-1">Documents requis</h2>
                <p className="text-sm text-muted-foreground mb-6">
                  Ces documents permettent à nos équipes de valider votre profil <strong>{profile?.label}</strong>.
                  Les formats acceptés sont PDF, JPG et PNG (max 20 Mo).
                </p>
                <div className="space-y-4">
                  {profile?.documents.map((doc) => (
                    <DocUpload
                      key={doc.key}
                      docKey={doc.key}
                      label={doc.label}
                      required={doc.required}
                      onFileSelected={(file) => setUploadedDocs((prev) => ({ ...prev, [doc.key]: file }))}
                      uploaded={!!uploadedDocs[doc.key]}
                    />
                  ))}
                </div>
                <div className="flex gap-3 mt-6">
                  <Button
                    variant="outline"
                    onClick={() => { setStep("done"); }}
                  >
                    Passer cette étape
                  </Button>
                  <Button
                    className="flex-1"
                    onClick={handleDocUpload}
                    disabled={loading || profile?.documents.filter((d) => d.required).some((d) => !uploadedDocs[d.key])}
                  >
                    {loading ? "Envoi..." : "Envoyer les documents"} <Upload className="w-4 h-4 ml-2" />
                  </Button>
                </div>
              </div>
            </motion.div>
          )}

          {/* STEP 4: Done */}
          {step === "done" && (
            <motion.div key="done" initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }}>
              <div className="bg-card border border-border rounded-2xl p-10 shadow-lg text-center">
                <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: "spring", delay: 0.2 }}>
                  <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6">
                    <CheckCircle2 className="w-10 h-10 text-green-500" />
                  </div>
                </motion.div>
                <h2 className="text-2xl font-bold mb-2">Compte créé avec succès !</h2>
                <p className="text-muted-foreground mb-2">
                  Bienvenue sur InsuranceCore, <strong>{form.name}</strong>.
                </p>
                {!["client", "participant"].includes(selectedProfile || "") && (
                  <p className="text-sm text-amber-600 bg-amber-50 border border-amber-200 rounded-lg p-3 mb-6">
                    ⏳ Votre profil est en attente de validation par notre équipe. Vous serez notifié par email.
                  </p>
                )}
                <Button className="w-full" onClick={() => setLocation("/tableau-de-bord")}>
                  Accéder à mon tableau de bord <ArrowRight className="w-4 h-4 ml-2" />
                </Button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

function DocUpload({ docKey, label, required, onFileSelected, uploaded }: {
  docKey: string; label: string; required: boolean;
  onFileSelected: (f: File) => void; uploaded: boolean;
}) {
  const ref = useRef<HTMLInputElement>(null);
  return (
    <div className={`border-2 rounded-xl p-4 transition-all ${uploaded ? "border-green-400 bg-green-50" : "border-border hover:border-primary/40"}`}>
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          {uploaded ? <CheckCircle2 className="w-5 h-5 text-green-500 shrink-0 mt-0.5" /> : <FileText className="w-5 h-5 text-muted-foreground shrink-0 mt-0.5" />}
          <div>
            <p className="text-sm font-medium">{label}</p>
            {required && <span className="text-xs text-destructive">* Obligatoire</span>}
            {uploaded && <p className="text-xs text-green-600 mt-0.5">Fichier sélectionné ✓</p>}
          </div>
        </div>
        <button
          type="button"
          onClick={() => ref.current?.click()}
          className="shrink-0 px-3 py-1.5 text-xs bg-primary text-white rounded-lg hover:bg-primary/90 transition-colors flex items-center gap-1.5"
        >
          <Upload className="w-3 h-3" /> {uploaded ? "Changer" : "Choisir"}
        </button>
      </div>
      <input
        ref={ref}
        type="file"
        accept=".pdf,.jpg,.jpeg,.png"
        className="hidden"
        onChange={(e) => { if (e.target.files?.[0]) onFileSelected(e.target.files[0]); }}
      />
    </div>
  );
}
