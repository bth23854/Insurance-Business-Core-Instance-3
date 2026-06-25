import { ReactNode, useState, useEffect, useRef } from "react";
import { Link, useLocation } from "wouter";
import { motion, AnimatePresence, useScroll, useTransform, useMotionValueEvent } from "framer-motion";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/use-auth";
import { apiGet, apiPatch } from "@/hooks/use-api";
import {
  Shield, Menu, X, ChevronDown, Bell, MessageSquare,
  Users, BookOpen, Building2, Radio, Mail, LayoutDashboard,
  LogOut, HelpCircle, Tag, GraduationCap, FileText, Podcast,
  Sparkles
} from "lucide-react";

const navItems = [
  { href: "/courtiers", label: "Courtiers", icon: Users },
  { href: "/formations", label: "Formations", icon: BookOpen },
  { href: "/assurances", label: "Assurances", icon: Shield },
  { href: "/compagnies", label: "Compagnies", icon: Building2 },
  { href: "/promotions", label: "Promotions", icon: Tag },
  { href: "/chat", label: "Chat", icon: Bell },
  { href: "/questions", label: "Questions", icon: HelpCircle },
];

const educationItems = [
  { href: "/blog", label: "Blog", icon: FileText },
  { href: "/podcasts", label: "Podcasts", icon: Radio },
  { href: "/forums", label: "Forums", icon: MessageSquare },
  { href: "/newsletters", label: "Newsletter", icon: Mail },
];

interface Notif { id: number; title: string; message: string; isRead: boolean; link?: string; type: string; createdAt: string; }

const staggerContainer = {
  hidden: {},
  show: { transition: { staggerChildren: 0.05 } },
};
const staggerItem = {
  hidden: { opacity: 0, y: -8 },
  show: { opacity: 1, y: 0, transition: { type: "spring", stiffness: 300, damping: 24 } },
};

export function Layout({ children }: { children: ReactNode }) {
  const { isAuthenticated, logout, user } = useAuth();
  const [location] = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [educOpen, setEducOpen] = useState(false);
  const [notifs, setNotifs] = useState<Notif[]>([]);
  const [unread, setUnread] = useState(0);
  const [scrolled, setScrolled] = useState(false);
  const [scrollProgress, setScrollProgress] = useState(0);
  const educRef = useRef<HTMLDivElement>(null);
  const leaveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const handleScroll = () => {
      const y = window.scrollY;
      setScrolled(y > 20);
      const docH = document.documentElement.scrollHeight - window.innerHeight;
      setScrollProgress(docH > 0 ? (y / docH) * 100 : 0);
    };
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  useEffect(() => {
    if (!isAuthenticated) return;
    const fetchNotifs = () => {
      apiGet<Notif[]>("/notifications").then(data => {
        setNotifs(data.slice().reverse().slice(0, 10));
        setUnread(data.filter(n => !n.isRead).length);
      }).catch(() => {});
    };
    fetchNotifs();
    const interval = setInterval(fetchNotifs, 15000);
    return () => clearInterval(interval);
  }, [isAuthenticated]);

  useEffect(() => {
    setMobileOpen(false);
    setUserMenuOpen(false);
    setNotifOpen(false);
    setEducOpen(false);
  }, [location]);

  async function markAllRead() {
    try {
      await apiPatch("/notifications/read-all", {});
      setNotifs(prev => prev.map(n => ({ ...n, isRead: true })));
      setUnread(0);
    } catch {}
  }

  function handleEducEnter() {
    if (leaveTimer.current) clearTimeout(leaveTimer.current);
    setEducOpen(true);
  }
  function handleEducLeave() {
    leaveTimer.current = setTimeout(() => setEducOpen(false), 120);
  }

  const isEducActive = educationItems.some(i => location === i.href);

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <header
        className={`sticky top-0 z-50 w-full transition-all duration-300 ${
          scrolled
            ? "bg-background/80 backdrop-blur-xl shadow-lg shadow-primary/5 border-b border-border/40"
            : "bg-background/95 backdrop-blur-md border-b border-border/60"
        }`}
      >
        {/* Scroll progress bar */}
        <motion.div
          className="absolute bottom-0 left-0 h-[2px] bg-gradient-to-r from-primary via-blue-400 to-primary/60 origin-left z-10"
          style={{ scaleX: scrollProgress / 100, transformOrigin: "left" }}
          transition={{ ease: "linear" }}
        />

        <div className="container mx-auto px-4 h-16 flex items-center justify-between">
          {/* Logo */}
          <Link href="/" className="flex items-center gap-2.5 text-primary font-bold text-xl shrink-0 group">
            <motion.div
              whileHover={{ rotate: [0, -10, 14, -8, 5, 0], scale: 1.1 }}
              transition={{ duration: 0.6, type: "spring" }}
              className="relative"
            >
              <Shield className="w-7 h-7 text-primary drop-shadow-sm" />
              <motion.div
                className="absolute inset-0 rounded-full bg-primary/20"
                initial={{ scale: 0, opacity: 0 }}
                whileHover={{ scale: 1.8, opacity: 0 }}
                transition={{ duration: 0.4 }}
              />
            </motion.div>
            <span className="bg-gradient-to-r from-primary via-blue-500 to-primary bg-clip-text text-transparent bg-[length:200%_auto] group-hover:animate-gradient">
              InsuranceCore
            </span>
          </Link>

          {/* Desktop Nav */}
          <nav className="hidden lg:flex items-center gap-0.5 text-sm font-medium overflow-x-auto" style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}>
            {navItems.map((item, i) => {
              const isActive = location === item.href;
              return (
                <Link key={item.href} href={item.href}>
                  <motion.span
                    className={`relative px-2.5 py-1.5 rounded-md transition-colors cursor-pointer flex items-center gap-1 whitespace-nowrap ${
                      isActive
                        ? "text-primary font-semibold"
                        : "text-foreground/70 hover:text-foreground"
                    }`}
                    whileHover={{ scale: 1.04, y: -1 }}
                    whileTap={{ scale: 0.96 }}
                    initial={{ opacity: 0, y: -10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.05, type: "spring", stiffness: 300 }}
                  >
                    {isActive && (
                      <motion.span
                        layoutId="nav-active"
                        className="absolute inset-0 bg-primary/10 rounded-md"
                        transition={{ type: "spring", stiffness: 500, damping: 30 }}
                      />
                    )}
                    <span className="relative z-10">{item.label}</span>
                    {isActive && (
                      <motion.span
                        layoutId="nav-underline"
                        className="absolute bottom-0 left-2.5 right-2.5 h-0.5 bg-primary rounded-full"
                        transition={{ type: "spring", stiffness: 500, damping: 30 }}
                      />
                    )}
                  </motion.span>
                </Link>
              );
            })}

            {/* ÉDUCATION dropdown */}
            <div
              ref={educRef}
              className="relative"
              onMouseEnter={handleEducEnter}
              onMouseLeave={handleEducLeave}
            >
              <motion.button
                className={`relative px-2.5 py-1.5 rounded-md transition-colors flex items-center gap-1 whitespace-nowrap text-sm font-medium ${
                  isEducActive ? "text-primary font-semibold" : "text-foreground/70 hover:text-foreground"
                }`}
                whileHover={{ scale: 1.04, y: -1 }}
                whileTap={{ scale: 0.96 }}
                onClick={() => setEducOpen(!educOpen)}
              >
                {isEducActive && (
                  <motion.span
                    layoutId="nav-active"
                    className="absolute inset-0 bg-primary/10 rounded-md"
                    transition={{ type: "spring", stiffness: 500, damping: 30 }}
                  />
                )}
                <GraduationCap className="w-3.5 h-3.5 relative z-10" />
                <span className="relative z-10">ÉDUCATION</span>
                <motion.div
                  animate={{ rotate: educOpen ? 180 : 0 }}
                  transition={{ type: "spring", stiffness: 300, damping: 20 }}
                  className="relative z-10"
                >
                  <ChevronDown className="w-3 h-3" />
                </motion.div>
              </motion.button>

              <AnimatePresence>
                {educOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: -8, scale: 0.94 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -8, scale: 0.94 }}
                    transition={{ type: "spring", stiffness: 400, damping: 28 }}
                    onMouseEnter={handleEducEnter}
                    onMouseLeave={handleEducLeave}
                    className="absolute top-full left-0 mt-2 w-48 bg-card/95 backdrop-blur-xl border border-border/60 rounded-2xl shadow-2xl shadow-primary/10 overflow-hidden z-50"
                  >
                    <div className="p-1">
                      {educationItems.map((item, i) => (
                        <Link key={item.href} href={item.href} onClick={() => setEducOpen(false)}>
                          <motion.div
                            initial={{ opacity: 0, x: -8 }}
                            animate={{ opacity: 1, x: 0 }}
                            transition={{ delay: i * 0.06 }}
                            className={`flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm cursor-pointer transition-all group ${
                              location === item.href
                                ? "bg-primary/10 text-primary font-medium"
                                : "hover:bg-muted text-foreground/80 hover:text-foreground"
                            }`}
                          >
                            <div className={`p-1.5 rounded-lg transition-colors ${location === item.href ? "bg-primary/20 text-primary" : "bg-muted group-hover:bg-primary/10 group-hover:text-primary"}`}>
                              <item.icon className="w-3.5 h-3.5" />
                            </div>
                            {item.label}
                          </motion.div>
                        </Link>
                      ))}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </nav>

          {/* Right side actions */}
          <div className="flex items-center gap-2">
            {/* Notifications */}
            {isAuthenticated && (
              <div className="relative">
                <motion.button
                  onClick={() => { setNotifOpen(!notifOpen); setUserMenuOpen(false); }}
                  className="relative p-2 rounded-xl hover:bg-muted transition-colors"
                  whileHover={{ scale: 1.08 }}
                  whileTap={{ scale: 0.92 }}
                >
                  <motion.div
                    animate={unread > 0 ? { rotate: [0, -12, 12, -8, 8, 0] } : {}}
                    transition={{ duration: 0.6, repeat: Infinity, repeatDelay: 4 }}
                  >
                    <Bell className="w-5 h-5 text-foreground/70" />
                  </motion.div>
                  <AnimatePresence>
                    {unread > 0 && (
                      <motion.span
                        key="badge"
                        initial={{ scale: 0, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        exit={{ scale: 0, opacity: 0 }}
                        transition={{ type: "spring", stiffness: 500 }}
                        className="absolute -top-0.5 -right-0.5 bg-red-500 text-white text-[10px] rounded-full min-w-[18px] min-h-[18px] flex items-center justify-center font-bold px-0.5"
                      >
                        {unread > 9 ? "9+" : unread}
                      </motion.span>
                    )}
                  </AnimatePresence>
                </motion.button>

                <AnimatePresence>
                  {notifOpen && (
                    <motion.div
                      initial={{ opacity: 0, y: -10, scale: 0.94 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: -10, scale: 0.94 }}
                      transition={{ type: "spring", stiffness: 400, damping: 28 }}
                      className="absolute right-0 mt-2 w-80 bg-card/95 backdrop-blur-xl border border-border/60 rounded-2xl shadow-2xl shadow-primary/10 overflow-hidden z-50"
                    >
                      <div className="flex items-center justify-between px-4 py-3 border-b border-border bg-muted/30">
                        <span className="font-semibold text-sm flex items-center gap-2">
                          <Sparkles className="w-3.5 h-3.5 text-primary" />
                          Notifications {unread > 0 && <span className="text-primary">({unread})</span>}
                        </span>
                        {unread > 0 && (
                          <button className="text-xs text-primary hover:underline" onClick={markAllRead}>
                            Tout marquer lu
                          </button>
                        )}
                      </div>
                      <div className="max-h-72 overflow-y-auto divide-y divide-border">
                        {notifs.length === 0 ? (
                          <div className="py-8 text-center text-muted-foreground text-sm">
                            <Bell className="w-8 h-8 mx-auto mb-2 opacity-30" />
                            Aucune notification
                          </div>
                        ) : notifs.map((n, i) => (
                          <motion.div
                            key={n.id}
                            initial={{ opacity: 0, x: 10 }}
                            animate={{ opacity: 1, x: 0 }}
                            transition={{ delay: i * 0.04 }}
                            className={`px-4 py-3 text-sm cursor-pointer hover:bg-muted/40 transition-colors ${!n.isRead ? "bg-primary/5" : ""}`}
                            onClick={() => {
                              if (n.link) window.location.href = n.link;
                              setNotifOpen(false);
                              apiPatch(`/notifications/${n.id}/read`, {}).catch(() => {});
                              setUnread(p => Math.max(0, p - 1));
                              setNotifs(prev => prev.map(x => x.id === n.id ? { ...x, isRead: true } : x));
                            }}
                          >
                            <p className={`font-medium mb-0.5 ${!n.isRead ? "text-primary" : ""}`}>{n.title}</p>
                            <p className="text-muted-foreground text-xs line-clamp-2">{n.message}</p>
                          </motion.div>
                        ))}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            )}

            {/* User menu */}
            {isAuthenticated ? (
              <div className="relative">
                <motion.button
                  onClick={() => { setUserMenuOpen(!userMenuOpen); setNotifOpen(false); }}
                  className="flex items-center gap-2 px-3 py-1.5 rounded-xl border border-border bg-card hover:bg-muted/60 hover:border-primary/30 transition-all"
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                >
                  <motion.div
                    className="w-7 h-7 rounded-full bg-gradient-to-br from-primary to-blue-500 flex items-center justify-center text-white font-bold text-xs shadow-sm"
                    whileHover={{ scale: 1.1 }}
                  >
                    {user?.name?.[0]?.toUpperCase() || "U"}
                  </motion.div>
                  <span className="hidden sm:block text-sm font-medium max-w-20 truncate">{user?.name}</span>
                  <motion.div animate={{ rotate: userMenuOpen ? 180 : 0 }} transition={{ type: "spring", stiffness: 300, damping: 20 }}>
                    <ChevronDown className="w-3.5 h-3.5 text-muted-foreground" />
                  </motion.div>
                </motion.button>

                <AnimatePresence>
                  {userMenuOpen && (
                    <motion.div
                      initial={{ opacity: 0, y: -10, scale: 0.94 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: -10, scale: 0.94 }}
                      transition={{ type: "spring", stiffness: 400, damping: 28 }}
                      className="absolute right-0 mt-2 w-56 bg-card/95 backdrop-blur-xl border border-border/60 rounded-2xl shadow-2xl shadow-primary/10 overflow-hidden z-50"
                    >
                      <div className="px-4 py-3 border-b border-border bg-gradient-to-br from-primary/5 to-blue-50/30">
                        <div className="flex items-center gap-2.5">
                          <div className="w-9 h-9 rounded-full bg-gradient-to-br from-primary to-blue-500 flex items-center justify-center text-white font-bold text-sm shadow">
                            {user?.name?.[0]?.toUpperCase() || "U"}
                          </div>
                          <div className="min-w-0">
                            <p className="text-sm font-semibold truncate">{user?.name}</p>
                            <p className="text-xs text-muted-foreground truncate">{user?.email}</p>
                          </div>
                        </div>
                        <span className="mt-2 inline-block px-2 py-0.5 text-xs bg-primary/10 text-primary rounded-full capitalize">{user?.profileType}</span>
                      </div>
                      <div className="p-1">
                        <Link href="/tableau-de-bord" onClick={() => setUserMenuOpen(false)}>
                          <motion.div
                            whileHover={{ x: 3 }}
                            className="flex items-center gap-2 px-3 py-2.5 hover:bg-muted rounded-xl cursor-pointer text-sm transition-colors"
                          >
                            <div className="p-1.5 bg-primary/10 rounded-lg"><LayoutDashboard className="w-3.5 h-3.5 text-primary" /></div>
                            Mon tableau de bord
                          </motion.div>
                        </Link>
                        <div className="border-t border-border mt-1 pt-1">
                          <motion.button
                            whileHover={{ x: 3 }}
                            onClick={() => { logout(); setUserMenuOpen(false); }}
                            className="w-full flex items-center gap-2 px-3 py-2.5 hover:bg-destructive/10 rounded-xl text-sm text-destructive cursor-pointer transition-colors"
                          >
                            <div className="p-1.5 bg-destructive/10 rounded-lg"><LogOut className="w-3.5 h-3.5" /></div>
                            Déconnexion
                          </motion.button>
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <Link href="/connexion">
                  <Button variant="ghost" size="sm" className="hidden sm:flex">Connexion</Button>
                </Link>
                <Link href="/inscription">
                  <motion.div whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}>
                    <Button size="sm" className="bg-primary hover:bg-primary/90 shadow-sm shadow-primary/30">
                      S'inscrire
                    </Button>
                  </motion.div>
                </Link>
              </div>
            )}

            {/* Mobile hamburger */}
            <motion.button
              className="lg:hidden p-2 rounded-xl hover:bg-muted transition-colors"
              onClick={() => setMobileOpen(!mobileOpen)}
              whileTap={{ scale: 0.9 }}
            >
              <AnimatePresence mode="wait">
                {mobileOpen ? (
                  <motion.div key="close" initial={{ rotate: -90, opacity: 0 }} animate={{ rotate: 0, opacity: 1 }} exit={{ rotate: 90, opacity: 0 }} transition={{ duration: 0.2 }}>
                    <X className="w-5 h-5" />
                  </motion.div>
                ) : (
                  <motion.div key="open" initial={{ rotate: 90, opacity: 0 }} animate={{ rotate: 0, opacity: 1 }} exit={{ rotate: -90, opacity: 0 }} transition={{ duration: 0.2 }}>
                    <Menu className="w-5 h-5" />
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.button>
          </div>
        </div>

        {/* Mobile menu */}
        <AnimatePresence>
          {mobileOpen && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ type: "spring", stiffness: 300, damping: 30 }}
              className="lg:hidden border-t border-border/60 overflow-hidden bg-background/98 backdrop-blur-xl"
            >
              <motion.nav
                variants={staggerContainer}
                initial="hidden"
                animate="show"
                className="container mx-auto px-4 py-3 flex flex-col gap-1"
              >
                {navItems.map((item) => (
                  <motion.div key={item.href} variants={staggerItem}>
                    <Link href={item.href} onClick={() => setMobileOpen(false)}>
                      <div className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium cursor-pointer transition-all ${
                        location === item.href
                          ? "bg-primary/10 text-primary"
                          : "hover:bg-muted text-foreground/80"
                      }`}>
                        <div className={`p-1.5 rounded-lg ${location === item.href ? "bg-primary/20" : "bg-muted"}`}>
                          <item.icon className="w-3.5 h-3.5" />
                        </div>
                        {item.label}
                      </div>
                    </Link>
                  </motion.div>
                ))}

                <motion.div variants={staggerItem} className="mt-2 mb-0.5">
                  <div className="flex items-center gap-2 px-3 py-1.5 text-xs font-bold text-muted-foreground uppercase tracking-wider">
                    <div className="p-1 bg-primary/10 rounded-lg"><GraduationCap className="w-3 h-3 text-primary" /></div>
                    ÉDUCATION
                  </div>
                  {educationItems.map((item, i) => (
                    <motion.div
                      key={item.href}
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: i * 0.06 }}
                    >
                      <Link href={item.href} onClick={() => setMobileOpen(false)}>
                        <div className={`flex items-center gap-3 px-3 py-2 rounded-xl text-sm font-medium cursor-pointer ml-2 transition-all ${
                          location === item.href ? "bg-primary/10 text-primary" : "hover:bg-muted text-foreground/80"
                        }`}>
                          <item.icon className="w-4 h-4" />{item.label}
                        </div>
                      </Link>
                    </motion.div>
                  ))}
                </motion.div>

                {!isAuthenticated && (
                  <motion.div variants={staggerItem}>
                    <Link href="/inscription" onClick={() => setMobileOpen(false)}>
                      <Button className="w-full mt-2 shadow-sm shadow-primary/20">S'inscrire gratuitement</Button>
                    </Link>
                  </motion.div>
                )}
              </motion.nav>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      <main className="flex-1">{children}</main>

      <footer className="border-t bg-gradient-to-br from-muted/50 to-background mt-16 py-16">
        <div className="container mx-auto px-4">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-10 mb-10">
            <div className="col-span-2">
              <div className="flex items-center gap-2.5 mb-4 text-primary font-bold text-xl">
                <Shield className="w-6 h-6" />
                <span className="bg-gradient-to-r from-primary to-blue-500 bg-clip-text text-transparent">InsuranceCore Cameroun</span>
              </div>
              <p className="text-muted-foreground text-sm leading-relaxed max-w-sm">
                L'assurance, comme la tontine, est un système de solidarité financière. En payant
                une cotisation régulière (la prime), vous rejoignez un groupe qui se protège
                mutuellement contre les risques. Données conformes MINFI 2026 et CIMA.
              </p>
            </div>
            <div>
              <h4 className="font-semibold mb-4 text-sm uppercase tracking-wider">Ressources</h4>
              <div className="flex flex-col gap-2 text-sm text-muted-foreground">
                {[
                  ["Courtiers agréés MINFI", "/courtiers"],
                  ["Formations en assurance", "/formations"],
                  ["Types d'assurance", "/assurances"],
                  ["Compagnies", "/compagnies"],
                  ["Promotions", "/promotions"],
                ].map(([l, h]) => (
                  <Link key={h} href={h} className="hover:text-primary transition-colors hover:translate-x-1 inline-block">{l}</Link>
                ))}
              </div>
            </div>
            <div>
              <h4 className="font-semibold mb-4 text-sm uppercase tracking-wider">Communauté</h4>
              <div className="flex flex-col gap-2 text-sm text-muted-foreground">
                {[
                  ["Blog & Actualités", "/blog"],
                  ["Forums de discussion", "/forums"],
                  ["Chat communautaire", "/chat"],
                  ["Newsletter", "/newsletters"],
                  ["Podcasts", "/podcasts"],
                  ["Questions aux pros", "/questions"],
                ].map(([l, h]) => (
                  <Link key={h} href={h} className="hover:text-primary transition-colors hover:translate-x-1 inline-block">{l}</Link>
                ))}
              </div>
            </div>
          </div>
          <div className="border-t border-border pt-6 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-muted-foreground">
            <span>© {new Date().getFullYear()} InsuranceCore Cameroun. Tous droits réservés.</span>
            <span>Données conformes aux registres MINFI 2026 · Réglementation CIMA</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
