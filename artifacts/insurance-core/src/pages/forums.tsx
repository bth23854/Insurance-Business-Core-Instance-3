import { useState, useEffect } from "react";
import { Link } from "wouter";
import { motion } from "framer-motion";
import { useAuth } from "@/hooks/use-auth";
import { useToast } from "@/hooks/use-toast";
import { apiGet, apiPost } from "@/hooks/use-api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { MessageSquare, Plus, Eye, Search, Pin, Lock, Clock, User } from "lucide-react";

const CATEGORIES = ["general", "assurance-vie", "assurance-auto", "IARD", "courtage", "reglementation", "formations", "evenements"];

interface Topic {
  id: number;
  title: string;
  content: string;
  category: string;
  authorName: string;
  isPinned: boolean;
  isClosed: boolean;
  views: number;
  repliesCount: number;
  createdAt: string;
  updatedAt: string;
}

export default function Forums() {
  const { isAuthenticated } = useAuth();
  const { toast } = useToast();
  const [topics, setTopics] = useState<Topic[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("all");
  const [page, setPage] = useState(1);
  const [newTopic, setNewTopic] = useState({ title: "", content: "", category: "general" });
  const [dialogOpen, setDialogOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    loadTopics();
  }, [category, page]);

  async function loadTopics() {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page: String(page), limit: "15" });
      if (category !== "all") params.set("category", category);
      const data: any = await apiGet(`/forums?${params}`);
      setTopics(data.data || []);
      setTotal(data.total || 0);
    } catch { setTopics([]); }
    finally { setLoading(false); }
  }

  const filtered = search
    ? topics.filter((t) => t.title.toLowerCase().includes(search.toLowerCase()))
    : topics;

  async function createTopic() {
    if (!newTopic.title || !newTopic.content) {
      toast({ variant: "destructive", title: "Erreur", description: "Titre et contenu requis" });
      return;
    }
    setSubmitting(true);
    try {
      const created = await apiPost<Topic>("/forums", newTopic);
      setTopics((prev) => [created, ...prev]);
      setDialogOpen(false);
      setNewTopic({ title: "", content: "", category: "general" });
      toast({ title: "Sujet créé", description: "Votre sujet a été publié." });
    } catch (e: any) {
      toast({ variant: "destructive", title: "Erreur", description: e.message });
    } finally { setSubmitting(false); }
  }

  return (
    <div className="container mx-auto px-4 py-12 max-w-5xl">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
        <div>
          <motion.h1 initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} className="text-4xl font-bold mb-2">
            Forums
          </motion.h1>
          <p className="text-muted-foreground">Échangez avec la communauté des professionnels de l'assurance</p>
        </div>
        {isAuthenticated && (
          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogTrigger asChild>
              <Button className="shrink-0">
                <Plus className="w-4 h-4 mr-2" /> Nouveau sujet
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-lg">
              <DialogHeader><DialogTitle>Créer un nouveau sujet</DialogTitle></DialogHeader>
              <div className="space-y-4 mt-2">
                <div>
                  <label className="text-sm font-medium mb-1.5 block">Catégorie</label>
                  <Select value={newTopic.category} onValueChange={(v) => setNewTopic({ ...newTopic, category: v })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {CATEGORIES.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <label className="text-sm font-medium mb-1.5 block">Titre</label>
                  <Input placeholder="Titre du sujet..." value={newTopic.title} onChange={(e) => setNewTopic({ ...newTopic, title: e.target.value })} />
                </div>
                <div>
                  <label className="text-sm font-medium mb-1.5 block">Contenu</label>
                  <Textarea rows={5} placeholder="Décrivez votre question ou sujet..." value={newTopic.content} onChange={(e) => setNewTopic({ ...newTopic, content: e.target.value })} />
                </div>
                <Button onClick={createTopic} disabled={submitting} className="w-full">
                  {submitting ? "Publication..." : "Publier"}
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        )}
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3 mb-6">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input className="pl-10" placeholder="Rechercher un sujet..." value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <Select value={category} onValueChange={(v) => { setCategory(v); setPage(1); }}>
          <SelectTrigger className="w-full sm:w-48"><SelectValue placeholder="Catégorie" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Toutes les catégories</SelectItem>
            {CATEGORIES.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>

      {/* Topics list */}
      {loading ? (
        <div className="text-center py-20 text-muted-foreground">Chargement...</div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-20">
          <MessageSquare className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
          <p className="text-muted-foreground">Aucun sujet trouvé. {isAuthenticated ? "Soyez le premier à en créer un !" : ""}</p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((topic, i) => (
            <motion.div
              key={topic.id}
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.03 }}
            >
              <Link href={`/forums/${topic.id}`}>
                <div className="bg-card border border-border rounded-xl p-4 hover:border-primary/40 hover:shadow-md transition-all cursor-pointer group">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1.5 flex-wrap">
                        {topic.isPinned && <Pin className="w-3.5 h-3.5 text-amber-500 shrink-0" />}
                        {topic.isClosed && <Lock className="w-3.5 h-3.5 text-muted-foreground shrink-0" />}
                        <span className="text-xs bg-primary/10 text-primary px-2 py-0.5 rounded-full">{topic.category}</span>
                      </div>
                      <h3 className="font-semibold group-hover:text-primary transition-colors line-clamp-1">{topic.title}</h3>
                      <p className="text-sm text-muted-foreground line-clamp-1 mt-0.5">{topic.content}</p>
                      <div className="flex items-center gap-4 mt-2 text-xs text-muted-foreground">
                        <span className="flex items-center gap-1"><User className="w-3 h-3" />{topic.authorName}</span>
                        <span className="flex items-center gap-1"><Clock className="w-3 h-3" />{new Date(topic.createdAt).toLocaleDateString("fr-FR")}</span>
                      </div>
                    </div>
                    <div className="flex flex-col items-end gap-2 text-sm text-muted-foreground shrink-0">
                      <div className="flex items-center gap-1"><Eye className="w-3.5 h-3.5" />{topic.views}</div>
                      <div className="flex items-center gap-1 text-primary font-medium"><MessageSquare className="w-3.5 h-3.5" />{topic.repliesCount}</div>
                    </div>
                  </div>
                </div>
              </Link>
            </motion.div>
          ))}
        </div>
      )}

      {/* Pagination */}
      {total > 15 && (
        <div className="flex justify-center gap-2 mt-8">
          <Button variant="outline" size="sm" disabled={page === 1} onClick={() => setPage((p) => p - 1)}>Précédent</Button>
          <span className="px-4 py-1.5 text-sm text-muted-foreground">Page {page} / {Math.ceil(total / 15)}</span>
          <Button variant="outline" size="sm" disabled={page >= Math.ceil(total / 15)} onClick={() => setPage((p) => p + 1)}>Suivant</Button>
        </div>
      )}

      {!isAuthenticated && (
        <div className="mt-10 bg-primary/5 border border-primary/20 rounded-2xl p-8 text-center">
          <MessageSquare className="w-10 h-10 text-primary mx-auto mb-3" />
          <h3 className="font-bold text-lg mb-2">Participez aux discussions</h3>
          <p className="text-muted-foreground text-sm mb-4">Connectez-vous pour créer des sujets et répondre aux discussions</p>
          <Link href="/inscription"><Button>Rejoindre la communauté</Button></Link>
        </div>
      )}
    </div>
  );
}
