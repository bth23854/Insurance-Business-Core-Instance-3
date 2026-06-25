import { useEffect, useState, useRef } from "react";
import { Link } from "wouter";
import { motion, useInView, useScroll, useTransform, AnimatePresence } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Shield, PlayCircle, Building2, Users, BookOpen, ChevronRight,
  AlertCircle, CheckCircle2, CarFront, Heart, Home as HomeIcon, Plane, Truck, Wheat,
  HelpCircle, Tag, ArrowRight, Sparkles, TrendingUp, Star, Zap
} from "lucide-react";
import { useGetStats, useGetInsuranceTypes, useGetPodcasts } from "@workspace/api-client-react";

function FloatingParticle({ index }: { index: number }) {
  const size = 20 + (index % 4) * 15;
  const xPos = 5 + (index * 13) % 90;
  const delay = (index * 0.7) % 4;
  return (
    <motion.div
      className="absolute rounded-full bg-white/5 pointer-events-none"
      style={{ width: size, height: size, left: `${xPos}%`, top: `${10 + (index * 17) % 70}%` }}
      animate={{ y: [0, -(20 + index * 5), 0], opacity: [0.3, 0.7, 0.3], scale: [1, 1.1, 1] }}
      transition={{ duration: 4 + delay, repeat: Infinity, delay, ease: "easeInOut" }}
    />
  );
}

function AnimatedCounter({ value, label, icon: Icon, suffix = "" }: { value: number; label: string; icon: any; suffix?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, margin: "-50px" });
  const [count, setCount] = useState(0);

  useEffect(() => {
    if (!inView || value === 0) return;
    let start = 0;
    const duration = 2200;
    const increment = value / (duration / 16);
    const timer = setInterval(() => {
      start += increment;
      if (start >= value) { setCount(value); clearInterval(timer); }
      else { setCount(Math.floor(start)); }
    }, 16);
    return () => clearInterval(timer);
  }, [value, inView]);

  return (
    <motion.div
      ref={ref}
      className="flex flex-col items-center p-6 bg-card rounded-2xl border border-border/60 shadow-sm hover:shadow-xl hover:shadow-primary/5 hover:-translate-y-1 transition-all duration-300 group"
      whileHover={{ scale: 1.02 }}
    >
      <motion.div
        className="p-4 bg-gradient-to-br from-primary/15 to-blue-500/10 rounded-2xl mb-4 text-primary group-hover:from-primary/25 group-hover:to-blue-500/15 transition-all"
        whileHover={{ rotate: [0, -5, 5, 0] }}
        transition={{ duration: 0.4 }}
      >
        <Icon className="w-8 h-8" />
      </motion.div>
      <AnimatePresence>
        {inView && (
          <motion.div
            initial={{ opacity: 0, scale: 0.5 }}
            animate={{ opacity: 1, scale: 1 }}
            className="text-4xl font-extrabold mb-2 bg-gradient-to-br from-foreground to-foreground/70 bg-clip-text"
          >
            {count.toLocaleString("fr-FR")}{suffix}
          </motion.div>
        )}
      </AnimatePresence>
      <div className="text-sm font-medium text-muted-foreground uppercase tracking-wider text-center">{label}</div>
    </motion.div>
  );
}

const INSURANCE_EXPLICATIONS = [
  {
    icon: CarFront,
    titre: "Assurance Automobile",
    obligatoire: true,
    couleur: "from-blue-500 to-blue-600",
    bgColor: "bg-blue-50",
    explication: "La responsabilité civile automobile est obligatoire au Cameroun pour tout véhicule en circulation. Elle couvre les dommages causés aux tiers en cas d'accident.",
    couvertures: ["Dommages corporels aux tiers", "Dommages matériels aux tiers", "Défense et recours juridique"],
  },
  {
    icon: Heart,
    titre: "Assurance Vie",
    obligatoire: false,
    couleur: "from-red-500 to-pink-600",
    bgColor: "bg-red-50",
    explication: "L'assurance vie vous permet de constituer un capital pour vos proches ou pour vous-même. Elle garantit le versement d'un capital en cas de décès ou à l'échéance.",
    couvertures: ["Capital décès pour vos proches", "Épargne retraite", "Prêt immobilier couvert"],
  },
  {
    icon: HomeIcon,
    titre: "Assurance Habitation",
    obligatoire: false,
    couleur: "from-green-500 to-emerald-600",
    bgColor: "bg-green-50",
    explication: "Protégez votre logement et vos biens contre les risques du quotidien : incendie, vol, dégâts des eaux, catastrophes naturelles.",
    couvertures: ["Incendie et explosion", "Vol et vandalisme", "Dégâts des eaux"],
  },
  {
    icon: Plane,
    titre: "Assurance Voyage",
    obligatoire: false,
    couleur: "from-purple-500 to-violet-600",
    bgColor: "bg-purple-50",
    explication: "Lors de vos déplacements à l'étranger, l'assurance voyage vous couvre en cas d'accident, de maladie, de perte de bagages ou d'annulation.",
    couvertures: ["Frais médicaux à l'étranger", "Rapatriement sanitaire", "Annulation de voyage"],
  },
  {
    icon: Truck,
    titre: "Assurance Transport",
    obligatoire: false,
    couleur: "from-orange-500 to-amber-600",
    bgColor: "bg-orange-50",
    explication: "Indispensable pour les commerçants et entrepreneurs, cette assurance couvre les marchandises transportées contre la casse, le vol ou la perte.",
    couvertures: ["Marchandises en transit", "Dommages accidentels", "Vol de cargaison"],
  },
  {
    icon: Wheat,
    titre: "Assurance Agricole",
    obligatoire: false,
    couleur: "from-lime-500 to-green-600",
    bgColor: "bg-lime-50",
    explication: "Pour les agriculteurs camerounais, l'assurance agricole protège vos récoltes et votre bétail contre les aléas climatiques et les maladies animales.",
    couvertures: ["Pertes de récoltes", "Mortalité du bétail", "Aléas climatiques"],
  },
];

const HOW_IT_WORKS = [
  { step: "01", titre: "Choisissez votre assurance", desc: "Parcourez nos 13 types d'assurance et identifiez celle qui correspond à vos besoins. Obligatoire ou facultatif — nous vous expliquons tout.", icon: Shield, color: "from-blue-500 to-primary" },
  { step: "02", titre: "Trouvez un courtier agréé", desc: "Consultez notre annuaire des 123+ courtiers agréés MINFI 2026. Ces professionnels vous guident dans le choix du bon contrat au meilleur prix.", icon: Users, color: "from-primary to-indigo-600" },
  { step: "03", titre: "Comparez et souscrivez", desc: "Votre courtier compare les offres des compagnies partenaires (Activa, Chanas, AGF, Beneficial Life) et vous propose le contrat adapté.", icon: CheckCircle2, color: "from-indigo-600 to-purple-600" },
];

export default function Home() {
  const { data: stats } = useGetStats();
  const { data: insuranceTypes } = useGetInsuranceTypes();
  const { data: podcasts } = useGetPodcasts();
  const heroRef = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: heroRef, offset: ["start start", "end start"] });
  const heroY = useTransform(scrollYProgress, [0, 1], ["0%", "30%"]);
  const heroOpacity = useTransform(scrollYProgress, [0, 0.8], [1, 0]);

  return (
    <div className="flex flex-col min-h-screen">
      {/* ── HERO ── */}
      <section ref={heroRef} className="relative bg-primary text-primary-foreground py-24 lg:py-40 overflow-hidden">
        {/* Parallax bg */}
        <motion.div
          className="absolute inset-0 bg-[url('https://images.unsplash.com/photo-1454165804606-c3d57bc86b40?q=80&w=2070')] opacity-10 bg-cover bg-center"
          style={{ y: heroY }}
        />
        <div className="absolute inset-0 bg-gradient-to-br from-primary via-primary/90 to-blue-900/80" />

        {/* Floating particles */}
        {[...Array(12)].map((_, i) => <FloatingParticle key={i} index={i} />)}

        {/* Animated rings */}
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          {[200, 350, 500, 650].map((size, i) => (
            <motion.div
              key={size}
              className="absolute rounded-full border border-white/5"
              style={{ width: size, height: size }}
              animate={{ rotate: i % 2 === 0 ? 360 : -360, scale: [1, 1.02, 1] }}
              transition={{ duration: 20 + i * 8, repeat: Infinity, ease: "linear" }}
            />
          ))}
        </div>

        <motion.div
          className="container relative z-10 mx-auto px-4 text-center"
          style={{ opacity: heroOpacity }}
        >
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ type: "spring", stiffness: 200, damping: 20 }}
            className="inline-flex items-center gap-2 bg-white/10 backdrop-blur-sm border border-white/20 rounded-full px-4 py-2 text-sm font-medium mb-8"
          >
            <motion.div animate={{ rotate: [0, 10, -10, 0] }} transition={{ duration: 2, repeat: Infinity, delay: 1 }}>
              <Sparkles className="w-4 h-4" />
            </motion.div>
            Plateforme officielle · Données MINFI 2026
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1, type: "spring", stiffness: 150 }}
            className="text-4xl md:text-6xl lg:text-7xl font-extrabold mb-6 max-w-5xl mx-auto leading-tight tracking-tight"
          >
            Le portail de l'assurance{" "}
            <span className="relative inline-block">
              <span className="bg-gradient-to-r from-amber-300 via-orange-300 to-yellow-300 bg-clip-text text-transparent">
                professionnelle
              </span>
              <motion.div
                className="absolute -bottom-1 left-0 right-0 h-0.5 bg-gradient-to-r from-amber-300 to-yellow-300 rounded-full"
                initial={{ scaleX: 0 }}
                animate={{ scaleX: 1 }}
                transition={{ delay: 0.8, duration: 0.6 }}
              />
            </span>
            {" "}au Cameroun
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="text-lg md:text-xl text-primary-foreground/80 max-w-2xl mx-auto mb-10 leading-relaxed"
          >
            Comparez les offres, trouvez les meilleurs courtiers agréés MINFI, et informez-vous
            sur les produits d'assurance adaptés à vos besoins au Cameroun.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="flex flex-wrap justify-center gap-4 mb-16"
          >
            <Link href="/courtiers">
              <motion.div whileHover={{ scale: 1.05, y: -2 }} whileTap={{ scale: 0.97 }}>
                <Button size="lg" variant="secondary" className="font-bold px-8 shadow-xl shadow-black/20 gap-2">
                  <Users className="w-5 h-5" />Trouver un courtier
                </Button>
              </motion.div>
            </Link>
            <Link href="/assurances">
              <motion.div whileHover={{ scale: 1.05, y: -2 }} whileTap={{ scale: 0.97 }}>
                <Button size="lg" variant="outline" className="bg-transparent border-2 border-primary-foreground/40 text-primary-foreground hover:bg-primary-foreground hover:text-primary px-8 gap-2 backdrop-blur-sm">
                  <Shield className="w-5 h-5" />Découvrir les assurances
                </Button>
              </motion.div>
            </Link>
          </motion.div>

          {/* Mini stats in hero */}
          {stats && (
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.5 }}
              className="grid grid-cols-2 md:grid-cols-4 gap-4 max-w-3xl mx-auto"
            >
              {[
                { value: stats.totalBrokers, label: "Courtiers agréés" },
                { value: stats.totalCompanies, label: "Compagnies" },
                { value: stats.totalFormations, label: "Formations" },
                { value: stats.totalPodcasts, label: "Podcasts" },
              ].map((stat, i) => (
                <motion.div
                  key={stat.label}
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.5 + i * 0.08 }}
                  className="bg-white/10 backdrop-blur-sm border border-white/15 rounded-2xl p-4 text-center"
                >
                  <div className="text-2xl font-extrabold">{stat.value.toLocaleString("fr-FR")}</div>
                  <div className="text-xs text-primary-foreground/70 mt-0.5 font-medium">{stat.label}</div>
                </motion.div>
              ))}
            </motion.div>
          )}
        </motion.div>

        {/* Scroll indicator */}
        <motion.div
          className="absolute bottom-8 left-1/2 -translate-x-1/2 flex flex-col items-center gap-1 opacity-50"
          animate={{ y: [0, 8, 0] }}
          transition={{ duration: 2, repeat: Infinity }}
        >
          <div className="w-0.5 h-8 bg-white/50 rounded-full" />
          <div className="text-[10px] text-white/60 uppercase tracking-widest">Défiler</div>
        </motion.div>
      </section>

      {/* ── ANALOGIE TONTINE ── */}
      <section className="py-20 bg-gradient-to-br from-primary/5 to-background overflow-hidden">
        <div className="container mx-auto px-4">
          <motion.div
            initial={{ opacity: 0, y: 40 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-80px" }}
            transition={{ type: "spring", stiffness: 150 }}
            className="max-w-4xl mx-auto bg-card rounded-3xl p-8 md:p-12 shadow-xl border border-border/60 relative overflow-hidden"
          >
            <div className="absolute top-0 left-0 w-2 h-full bg-gradient-to-b from-primary to-blue-500 rounded-l-3xl" />
            <div className="absolute top-0 right-0 w-64 h-64 bg-primary/3 rounded-full -translate-y-1/2 translate-x-1/2 pointer-events-none" />
            <div className="relative z-10">
              <motion.div
                whileHover={{ rotate: [0, -5, 5, 0] }}
                transition={{ duration: 0.5 }}
                className="inline-block"
              >
                <Shield className="w-12 h-12 text-primary mb-6" />
              </motion.div>
              <h2 className="text-2xl md:text-3xl font-bold mb-4">L'assurance, c'est comme la tontine</h2>
              <div className="grid md:grid-cols-2 gap-6 text-muted-foreground">
                <div>
                  <p className="leading-relaxed mb-4">
                    <strong className="text-foreground">La tontine camerounaise</strong> est un système de solidarité où chaque membre cotise régulièrement pour aider celui qui en a besoin. L'assurance fonctionne exactement de la même façon.
                  </p>
                  <p className="leading-relaxed">
                    En payant votre <strong className="text-foreground">prime d'assurance</strong>, vous rejoignez un groupe de personnes qui se protègent mutuellement. Si un sinistre vous touche, la compagnie puise dans le fonds commun pour vous dédommager.
                  </p>
                </div>
                <div className="space-y-3">
                  {[
                    ["🤝", "Solidarité", "Des millions de personnes cotisent ensemble"],
                    ["💰", "Prime abordable", "Chacun paie un peu pour que tout le monde soit protégé"],
                    ["🛡️", "Protection garantie", "En cas de sinistre, le groupe vous soutient"],
                    ["📋", "Contrat légal", "Une assurance = une tontine encadrée par la loi CIMA"],
                  ].map(([emoji, titre, desc], i) => (
                    <motion.div
                      key={String(titre)}
                      initial={{ opacity: 0, x: 20 }}
                      whileInView={{ opacity: 1, x: 0 }}
                      viewport={{ once: true }}
                      transition={{ delay: i * 0.1 }}
                      className="flex items-start gap-3 bg-muted/50 hover:bg-muted transition-colors rounded-xl p-3.5 cursor-default"
                    >
                      <span className="text-xl shrink-0">{emoji}</span>
                      <div>
                        <p className="font-semibold text-sm text-foreground">{titre}</p>
                        <p className="text-xs text-muted-foreground">{desc}</p>
                      </div>
                    </motion.div>
                  ))}
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* ── STATS ANIMÉS ── */}
      {stats && (
        <section className="py-20">
          <div className="container mx-auto px-4">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              className="text-center mb-12"
            >
              <div className="inline-flex items-center gap-2 text-primary font-medium text-sm bg-primary/10 px-4 py-1.5 rounded-full mb-4">
                <TrendingUp className="w-4 h-4" />En chiffres
              </div>
              <h2 className="text-3xl md:text-4xl font-extrabold mb-2">InsuranceCore Cameroun</h2>
              <p className="text-muted-foreground">La plateforme de référence pour l'assurance professionnelle</p>
            </motion.div>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
              <AnimatedCounter value={stats.totalBrokers} label="Courtiers Agréés MINFI" icon={Users} />
              <AnimatedCounter value={stats.totalCompanies} label="Compagnies Partenaires" icon={Building2} />
              <AnimatedCounter value={stats.totalFormations} label="Programmes de Formation" icon={BookOpen} />
              <AnimatedCounter value={stats.totalPodcasts} label="Podcasts Éducatifs" icon={PlayCircle} />
            </div>
          </div>
        </section>
      )}

      {/* ── COMMENT ÇA MARCHE ── */}
      <section className="py-20 bg-gradient-to-br from-muted/40 to-background relative overflow-hidden">
        <div className="absolute inset-0 bg-grid-pattern opacity-[0.015] pointer-events-none" />
        <div className="container mx-auto px-4 relative z-10">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mb-16"
          >
            <div className="inline-flex items-center gap-2 text-primary font-medium text-sm bg-primary/10 px-4 py-1.5 rounded-full mb-4">
              <Zap className="w-4 h-4" />Simple et rapide
            </div>
            <h2 className="text-3xl md:text-4xl font-extrabold mb-3">Comment souscrire une assurance ?</h2>
            <p className="text-muted-foreground max-w-2xl mx-auto">3 étapes simples pour être bien couvert au Cameroun</p>
          </motion.div>
          <div className="grid md:grid-cols-3 gap-8 max-w-5xl mx-auto">
            {HOW_IT_WORKS.map((step, i) => (
              <motion.div
                key={step.step}
                initial={{ opacity: 0, y: 40 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-60px" }}
                transition={{ delay: i * 0.15, type: "spring", stiffness: 150 }}
                className="relative"
              >
                {i < HOW_IT_WORKS.length - 1 && (
                  <motion.div
                    className="hidden md:block absolute top-12 left-[calc(50%+3rem)] w-[calc(100%-6rem)] h-px bg-gradient-to-r from-border to-transparent"
                    initial={{ scaleX: 0 }}
                    whileInView={{ scaleX: 1 }}
                    viewport={{ once: true }}
                    transition={{ delay: 0.5 + i * 0.2, duration: 0.6 }}
                    style={{ transformOrigin: "left" }}
                  />
                )}
                <motion.div
                  whileHover={{ y: -8 }}
                  transition={{ type: "spring", stiffness: 300 }}
                  className="text-center bg-card border border-border/60 rounded-2xl p-8 shadow-sm hover:shadow-xl hover:shadow-primary/5 transition-all group cursor-default"
                >
                  <div className={`w-16 h-16 rounded-2xl bg-gradient-to-br ${step.color} text-white flex items-center justify-center text-2xl font-black mx-auto mb-5 shadow-lg group-hover:scale-110 transition-transform`}>
                    {step.step}
                  </div>
                  <step.icon className="w-7 h-7 text-primary mx-auto mb-3 opacity-60 group-hover:opacity-100 transition-opacity" />
                  <h3 className="font-bold text-lg mb-2 group-hover:text-primary transition-colors">{step.titre}</h3>
                  <p className="text-muted-foreground text-sm leading-relaxed">{step.desc}</p>
                </motion.div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ── TYPES D'ASSURANCE EXPLIQUÉS ── */}
      <section className="py-20">
        <div className="container mx-auto px-4">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="mb-12"
          >
            <div className="flex items-center justify-between flex-wrap gap-4 mb-4">
              <div>
                <div className="inline-flex items-center gap-2 text-primary font-medium text-sm bg-primary/10 px-4 py-1.5 rounded-full mb-3">
                  <Star className="w-4 h-4" />Couvertures disponibles
                </div>
                <h2 className="text-3xl md:text-4xl font-extrabold mb-2">Les principales assurances au Cameroun</h2>
                <p className="text-muted-foreground">Obligatoires et facultatives — ce qu'elles couvrent, expliqué simplement</p>
              </div>
              <Link href="/assurances">
                <Button variant="outline" className="gap-2 hover:bg-primary hover:text-white hover:border-primary transition-all">
                  Voir toutes <ArrowRight className="w-4 h-4" />
                </Button>
              </Link>
            </div>
          </motion.div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {INSURANCE_EXPLICATIONS.map((ins, i) => (
              <motion.div
                key={ins.titre}
                initial={{ opacity: 0, y: 40 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-40px" }}
                transition={{ delay: i * 0.08, type: "spring", stiffness: 150 }}
              >
                <Card className="h-full hover:shadow-xl hover:shadow-primary/5 hover:-translate-y-1 transition-all duration-300 group overflow-hidden border-border/60">
                  <div className={`h-1.5 bg-gradient-to-r ${ins.couleur}`} />
                  <CardHeader className="pb-3">
                    <div className="flex items-start gap-3">
                      <motion.div
                        className={`p-2.5 rounded-xl bg-gradient-to-br ${ins.couleur} text-white shrink-0 shadow-sm`}
                        whileHover={{ scale: 1.1, rotate: -5 }}
                        transition={{ type: "spring", stiffness: 300 }}
                      >
                        <ins.icon className="w-5 h-5" />
                      </motion.div>
                      <div>
                        <CardTitle className="text-base group-hover:text-primary transition-colors">{ins.titre}</CardTitle>
                        <div className="mt-1.5">
                          {ins.obligatoire
                            ? <span className="text-xs bg-red-100 text-red-700 border border-red-200 px-2 py-0.5 rounded-full font-medium inline-flex items-center gap-1"><AlertCircle className="w-3 h-3" />Obligatoire</span>
                            : <span className="text-xs bg-green-100 text-green-700 border border-green-200 px-2 py-0.5 rounded-full font-medium inline-flex items-center gap-1"><CheckCircle2 className="w-3 h-3" />Facultatif</span>
                          }
                        </div>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <p className="text-sm text-muted-foreground leading-relaxed">{ins.explication}</p>
                    <div className="space-y-1.5 pt-2 border-t border-border/60">
                      <p className="text-xs font-bold text-foreground uppercase tracking-wider mb-2">Ce qu'elle couvre</p>
                      {ins.couvertures.map((c, ci) => (
                        <motion.div
                          key={c}
                          initial={{ opacity: 0, x: -8 }}
                          whileInView={{ opacity: 1, x: 0 }}
                          viewport={{ once: true }}
                          transition={{ delay: ci * 0.06 }}
                          className="flex items-center gap-2 text-xs text-muted-foreground"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5 text-green-500 shrink-0" />{c}
                        </motion.div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ── CATALOGUE API ── */}
      {insuranceTypes && insuranceTypes.length > 0 && (
        <section className="py-20 bg-gradient-to-br from-muted/40 to-background">
          <div className="container mx-auto px-4">
            <div className="flex justify-between items-end mb-12 flex-wrap gap-4">
              <div>
                <div className="inline-flex items-center gap-2 text-primary font-medium text-sm bg-primary/10 px-4 py-1.5 rounded-full mb-3">
                  <Shield className="w-4 h-4" />Catalogue officiel
                </div>
                <h2 className="text-3xl font-extrabold mb-2">Catalogue des assurances</h2>
                <p className="text-muted-foreground">Conformément au Code des Assurances et à la réglementation CIMA</p>
              </div>
              <Link href="/assurances"><Button variant="outline">Voir tout <ArrowRight className="w-4 h-4 ml-1" /></Button></Link>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {insuranceTypes.slice(0, 3).map((type, i) => (
                <motion.div
                  key={type.id}
                  initial={{ opacity: 0, y: 24 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: i * 0.1, type: "spring", stiffness: 150 }}
                >
                  <Link href={`/assurances/${type.id}`}>
                    <Card className="hover:shadow-xl hover:shadow-primary/5 hover:-translate-y-1 hover:border-primary/30 transition-all duration-300 cursor-pointer group h-full border-border/60 rounded-2xl overflow-hidden">
                      <div className="h-1 bg-gradient-to-r from-primary to-blue-500" />
                      <CardHeader>
                        <CardTitle className="group-hover:text-primary transition-colors">{type.nom}</CardTitle>
                        <CardDescription>{type.categorie}</CardDescription>
                      </CardHeader>
                      <CardContent>
                        <p className="text-sm text-muted-foreground line-clamp-3 mb-4">{type.description}</p>
                        <div className="flex items-center justify-between">
                          {type.obligatoire
                            ? <span className="text-xs bg-red-100 text-red-700 border border-red-200 px-2.5 py-0.5 rounded-full">Obligatoire</span>
                            : <span className="text-xs bg-blue-100 text-blue-700 border border-blue-200 px-2.5 py-0.5 rounded-full">Facultatif</span>
                          }
                          <span className="text-xs text-primary flex items-center gap-1 font-semibold group-hover:gap-2 transition-all">
                            En savoir plus <ChevronRight className="w-3.5 h-3.5" />
                          </span>
                        </div>
                      </CardContent>
                    </Card>
                  </Link>
                </motion.div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ── QUESTIONS & PROMOTIONS CTA ── */}
      <section className="py-20">
        <div className="container mx-auto px-4">
          <div className="grid md:grid-cols-2 gap-6">
            <motion.div
              initial={{ opacity: 0, x: -30 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              transition={{ type: "spring", stiffness: 150 }}
            >
              <Link href="/questions">
                <motion.div
                  className="bg-gradient-to-br from-primary to-blue-700 text-white rounded-3xl p-8 hover:shadow-2xl hover:shadow-primary/20 transition-all cursor-pointer group h-full relative overflow-hidden"
                  whileHover={{ scale: 1.02, y: -4 }}
                  whileTap={{ scale: 0.98 }}
                >
                  <div className="absolute inset-0 bg-gradient-to-tl from-white/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                  <motion.div
                    whileHover={{ scale: 1.15, rotate: 10 }}
                    transition={{ type: "spring", stiffness: 300 }}
                    className="relative z-10"
                  >
                    <HelpCircle className="w-12 h-12 mb-5 opacity-80" />
                  </motion.div>
                  <h3 className="text-xl font-bold mb-2 relative z-10">Des questions sur l'assurance ?</h3>
                  <p className="opacity-80 text-sm mb-5 relative z-10">Nos professionnels agréés répondent à vos questions directement sur la plateforme.</p>
                  <motion.span
                    className="flex items-center gap-2 font-semibold text-sm relative z-10"
                    whileHover={{ x: 4 }}
                  >
                    Poser une question <ArrowRight className="w-4 h-4" />
                  </motion.span>
                </motion.div>
              </Link>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, x: 30 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              transition={{ type: "spring", stiffness: 150 }}
            >
              <Link href="/promotions">
                <motion.div
                  className="bg-gradient-to-br from-amber-500 to-orange-600 text-white rounded-3xl p-8 hover:shadow-2xl hover:shadow-amber-500/20 transition-all cursor-pointer group h-full relative overflow-hidden"
                  whileHover={{ scale: 1.02, y: -4 }}
                  whileTap={{ scale: 0.98 }}
                >
                  <div className="absolute inset-0 bg-gradient-to-tl from-white/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                  <motion.div
                    whileHover={{ scale: 1.15, rotate: -10 }}
                    transition={{ type: "spring", stiffness: 300 }}
                    className="relative z-10"
                  >
                    <Tag className="w-12 h-12 mb-5 opacity-80" />
                  </motion.div>
                  <h3 className="text-xl font-bold mb-2 relative z-10">Promotions des compagnies</h3>
                  <p className="opacity-80 text-sm mb-5 relative z-10">Découvrez les offres spéciales et codes promo des compagnies d'assurance partenaires.</p>
                  <motion.span
                    className="flex items-center gap-2 font-semibold text-sm relative z-10"
                    whileHover={{ x: 4 }}
                  >
                    Voir les promotions <ArrowRight className="w-4 h-4" />
                  </motion.span>
                </motion.div>
              </Link>
            </motion.div>
          </div>
        </div>
      </section>

      {/* ── PODCASTS ── */}
      {podcasts && podcasts.length > 0 && (
        <section className="py-20 bg-gradient-to-br from-muted/40 to-background">
          <div className="container mx-auto px-4">
            <div className="flex justify-between items-end mb-12 flex-wrap gap-4">
              <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}>
                <div className="inline-flex items-center gap-2 text-primary font-medium text-sm bg-primary/10 px-4 py-1.5 rounded-full mb-3">
                  <PlayCircle className="w-4 h-4" />Écouter
                </div>
                <h2 className="text-3xl font-extrabold mb-2">Podcasts éducatifs</h2>
                <p className="text-muted-foreground">Écoutez les experts de l'assurance au Cameroun</p>
              </motion.div>
              <Link href="/podcasts"><Button variant="outline">Tous les épisodes <ArrowRight className="w-4 h-4 ml-1" /></Button></Link>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {podcasts.slice(0, 2).map((podcast, i) => (
                <motion.div
                  key={podcast.id}
                  initial={{ opacity: 0, y: 24 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: i * 0.1, type: "spring", stiffness: 150 }}
                >
                  <Card className="flex flex-col sm:flex-row overflow-hidden hover:shadow-xl hover:shadow-primary/5 hover:-translate-y-1 transition-all duration-300 border-border/60 rounded-2xl group">
                    <div className="bg-gradient-to-br from-primary/10 to-purple-100/30 sm:w-1/3 flex items-center justify-center p-8 relative overflow-hidden">
                      <motion.div
                        animate={{ scale: [1, 1.1, 1] }}
                        transition={{ duration: 2.5, repeat: Infinity, delay: i * 0.5 }}
                      >
                        <PlayCircle className="w-14 h-14 text-primary/60 group-hover:text-primary transition-colors" />
                      </motion.div>
                    </div>
                    <div className="p-6 flex-1 flex flex-col justify-center">
                      <h3 className="font-bold text-lg mb-1 group-hover:text-primary transition-colors">{podcast.title}</h3>
                      <p className="text-sm text-muted-foreground mb-4">Par {podcast.author}</p>
                      <audio controls className="w-full" style={{ height: "36px" }} src={podcast.audioUrl} preload="none">
                        Votre navigateur ne supporte pas l'audio.
                      </audio>
                    </div>
                  </Card>
                </motion.div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ── CTA FINAL ── */}
      <section className="py-24 bg-primary text-primary-foreground relative overflow-hidden">
        <div className="absolute inset-0">
          {[...Array(8)].map((_, i) => <FloatingParticle key={i} index={i + 4} />)}
        </div>
        <div className="container mx-auto px-4 text-center relative z-10">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ type: "spring", stiffness: 150 }}
          >
            <motion.div
              animate={{ rotate: [0, 10, -10, 0] }}
              transition={{ duration: 4, repeat: Infinity }}
              className="inline-block mb-6"
            >
              <Shield className="w-16 h-16 mx-auto opacity-80" />
            </motion.div>
            <h2 className="text-3xl md:text-5xl font-extrabold mb-5 leading-tight">
              Rejoignez la communauté<br className="hidden md:block" /> InsuranceCore
            </h2>
            <p className="text-primary-foreground/80 max-w-2xl mx-auto mb-10 text-lg">
              Inscrivez-vous pour accéder aux forums, aux questions-réponses professionnelles,
              aux newsletters et à votre tableau de bord personnalisé.
            </p>
            <Link href="/inscription">
              <motion.div whileHover={{ scale: 1.05, y: -3 }} whileTap={{ scale: 0.97 }}>
                <Button size="lg" variant="secondary" className="font-bold px-12 shadow-xl shadow-black/20 gap-2 text-base">
                  <Sparkles className="w-5 h-5" />Créer un compte gratuit
                </Button>
              </motion.div>
            </Link>
          </motion.div>
        </div>
      </section>
    </div>
  );
}
