import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { useAuth } from "@/hooks/use-auth";
import { apiGet, apiPost, apiDelete, apiPatch, apiPostForm } from "@/hooks/use-api";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Plus, Trash2, Send, FileText, Newspaper, Radio, History, Mail, Eye, Upload, MessageSquare } from "lucide-react";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { MessagingPanel } from "@/components/messaging-panel";

interface Post { id: number; title: string; excerpt?: string; category: string; isPublished: boolean; views: number; createdAt: string; }
interface Podcast { id: number; title: string; author: string; duration?: string; audioUrl: string; authorId?: number; createdAt: string; }
interface Newsletter { id: number; title: string; excerpt?: string; isPublished: boolean; createdAt: string; }
interface HistoryItem { type: string; description: string; date: string; }

export default function JournalisteDashboard() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [posts, setPosts] = useState<Post[]>([]);
  const [podcasts, setPodcasts] = useState<Podcast[]>([]);
  const [newsletters, setNewsletters] = useState<Newsletter[]>([]);
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [postDialog, setPostDialog] = useState(false);
  const [podcastDialog, setPodcastDialog] = useState(false);
  const [nlDialog, setNlDialog] = useState(false);
  const [messagingOpen, setMessagingOpen] = useState(false);
  const [postForm, setPostForm] = useState({ title: "", content: "", excerpt: "", category: "actualités" });
  const [podcastForm, setPodcastForm] = useState({ title: "", description: "", duration: "" });
  const [audioFile, setAudioFile] = useState<File | null>(null);
  const [nlForm, setNlForm] = useState({ title: "", content: "", excerpt: "" });
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    Promise.all([
      apiGet<Post[]>("/blog/my").catch(() => []),
      apiGet<Podcast[]>("/podcasts").catch(() => []),
      apiGet<Newsletter[]>("/newsletters/mes-editions").catch(() => []),
    ]).then(([ps, pods, nls]) => {
      setPosts(ps);
      setPodcasts(pods.filter((p: any) => p.authorId === user?.id || p.author === user?.name));
      setNewsletters(nls);
    }).finally(() => setLoading(false));
  }, [user]);

  function addToHistory(type: string, description: string) {
    setHistory(prev => [{ type, description, date: new Date().toISOString() }, ...prev.slice(0, 19)]);
  }

  async function createPost(publish: boolean) {
    if (!postForm.title || !postForm.content) { toast({ variant: "destructive", title: "Champs requis" }); return; }
    setSubmitting(true);
    try {
      const post = await apiPost<Post>("/blog", postForm);
      if (publish) await apiPatch(`/blog/${post.id}/publish`, {}).catch(() => {});
      setPosts(prev => [{ ...post, isPublished: publish }, ...prev]);
      setPostDialog(false);
      setPostForm({ title: "", content: "", excerpt: "", category: "actualités" });
      addToHistory("article", `Article ${publish ? "publié" : "brouillon"} : ${post.title}`);
      toast({ title: publish ? "Article publié !" : "Brouillon enregistré" });
    } catch (e: any) { toast({ variant: "destructive", title: "Erreur", description: e.message }); }
    finally { setSubmitting(false); }
  }

  async function createPodcast() {
    if (!podcastForm.title || !audioFile) { toast({ variant: "destructive", title: "Titre et fichier audio requis" }); return; }
    setSubmitting(true);
    try {
      const fd = new FormData();
      fd.append("audio", audioFile);
      fd.append("title", podcastForm.title);
      fd.append("author", user?.name || "");
      if (podcastForm.description) fd.append("description", podcastForm.description);
      if (podcastForm.duration) fd.append("duration", podcastForm.duration);
      const pod = await apiPostForm<Podcast>("/podcasts", fd);
      setPodcasts(prev => [pod, ...prev]);
      setPodcastDialog(false);
      setPodcastForm({ title: "", description: "", duration: "" });
      setAudioFile(null);
      addToHistory("podcast", `Podcast publié : ${pod.title}`);
      toast({ title: "Podcast publié !" });
    } catch (e: any) { toast({ variant: "destructive", title: "Erreur", description: e.message }); }
    finally { setSubmitting(false); }
  }

  async function deletePodcast(id: number, title: string) {
    try {
      await apiDelete(`/podcasts/${id}`);
      setPodcasts(prev => prev.filter(p => p.id !== id));
      addToHistory("suppression", `Podcast supprimé : ${title}`);
      toast({ title: "Podcast supprimé" });
    } catch (e: any) { toast({ variant: "destructive", title: "Erreur", description: e.message }); }
  }

  async function createNewsletter(publish: boolean) {
    if (!nlForm.title || !nlForm.content) { toast({ variant: "destructive", title: "Titre et contenu requis" }); return; }
    setSubmitting(true);
    try {
      const nl = await apiPost<Newsletter>("/newsletters/editions", { ...nlForm, isPublished: publish });
      if (publish && !nl.isPublished) await apiPatch(`/newsletters/editions/${nl.id}/publish`, {}).catch(() => {});
      setNewsletters(prev => [{ ...nl, isPublished: publish }, ...prev]);
      setNlDialog(false);
      setNlForm({ title: "", content: "", excerpt: "" });
      addToHistory("newsletter", `Newsletter ${publish ? "publiée" : "sauvegardée"} : ${nl.title}`);
      toast({ title: publish ? "Newsletter publiée !" : "Brouillon enregistré" });
    } catch (e: any) { toast({ variant: "destructive", title: "Erreur", description: e.message }); }
    finally { setSubmitting(false); }
  }

  return (
    <div className="space-y-8">
      <div className="flex items-end justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-3xl font-bold mb-1">Espace Journaliste</h1>
          <p className="text-muted-foreground">Bienvenue, <span className="text-primary font-medium">{user?.name}</span></p>
        </div>
        <div className="flex gap-2 flex-wrap">
          <Button variant="secondary" size="sm" onClick={() => setMessagingOpen(true)}>
            <MessageSquare className="w-4 h-4 mr-1" />Messages
          </Button>
          <Dialog open={postDialog} onOpenChange={setPostDialog}>
            <DialogTrigger asChild><Button variant="outline" size="sm"><Plus className="w-4 h-4 mr-1" />Article</Button></DialogTrigger>
            <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
              <DialogHeader><DialogTitle>Rédiger un article</DialogTitle></DialogHeader>
              <div className="space-y-3 mt-2">
                <Input placeholder="Titre *" value={postForm.title} onChange={e => setPostForm({...postForm, title: e.target.value})} />
                <select className="w-full border rounded-lg px-3 py-2 text-sm bg-background" value={postForm.category} onChange={e => setPostForm({...postForm, category: e.target.value})}>
                  {["actualités", "enquêtes", "analyses", "réglementation", "marché"].map(c => <option key={c}>{c}</option>)}
                </select>
                <Textarea rows={2} placeholder="Résumé" value={postForm.excerpt} onChange={e => setPostForm({...postForm, excerpt: e.target.value})} />
                <Textarea rows={8} placeholder="Corps de l'article *" value={postForm.content} onChange={e => setPostForm({...postForm, content: e.target.value})} />
                <div className="flex gap-2">
                  <Button variant="outline" className="flex-1" onClick={() => createPost(false)} disabled={submitting}><FileText className="w-4 h-4 mr-1" />Brouillon</Button>
                  <Button className="flex-1" onClick={() => createPost(true)} disabled={submitting}><Send className="w-4 h-4 mr-1" />Publier</Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>
          <Dialog open={podcastDialog} onOpenChange={setPodcastDialog}>
            <DialogTrigger asChild><Button size="sm"><Radio className="w-4 h-4 mr-1" />Podcast</Button></DialogTrigger>
            <DialogContent className="max-w-md">
              <DialogHeader><DialogTitle>Publier un podcast</DialogTitle></DialogHeader>
              <div className="space-y-3 mt-2">
                <Input placeholder="Titre *" value={podcastForm.title} onChange={e => setPodcastForm({...podcastForm, title: e.target.value})} />
                <Textarea rows={2} placeholder="Description" value={podcastForm.description} onChange={e => setPodcastForm({...podcastForm, description: e.target.value})} />
                <Input placeholder="Durée (ex: 12:34)" value={podcastForm.duration} onChange={e => setPodcastForm({...podcastForm, duration: e.target.value})} />
                <div className="border-2 border-dashed border-border rounded-lg p-4 text-center">
                  <Upload className="w-6 h-6 mx-auto mb-2 text-muted-foreground" />
                  <p className="text-sm text-muted-foreground mb-2">Fichier audio (MP3, WAV, max 100MB)</p>
                  <input type="file" accept="audio/*" className="hidden" id="audio-upload" onChange={e => setAudioFile(e.target.files?.[0] || null)} />
                  <label htmlFor="audio-upload"><Button variant="outline" size="sm" asChild><span>Choisir un fichier</span></Button></label>
                  {audioFile && <p className="text-xs text-green-600 mt-2">✓ {audioFile.name}</p>}
                </div>
                <Button className="w-full" onClick={createPodcast} disabled={submitting || !audioFile}><Radio className="w-4 h-4 mr-1" />Publier le podcast</Button>
              </div>
            </DialogContent>
          </Dialog>
          <Dialog open={nlDialog} onOpenChange={setNlDialog}>
            <DialogTrigger asChild><Button variant="outline" size="sm"><Mail className="w-4 h-4 mr-1" />Newsletter</Button></DialogTrigger>
            <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
              <DialogHeader><DialogTitle>Rédiger une newsletter</DialogTitle></DialogHeader>
              <div className="space-y-3 mt-2">
                <Input placeholder="Titre *" value={nlForm.title} onChange={e => setNlForm({...nlForm, title: e.target.value})} />
                <Input placeholder="Résumé" value={nlForm.excerpt} onChange={e => setNlForm({...nlForm, excerpt: e.target.value})} />
                <Textarea rows={8} placeholder="Contenu *" value={nlForm.content} onChange={e => setNlForm({...nlForm, content: e.target.value})} />
                <div className="flex gap-2">
                  <Button variant="outline" className="flex-1" onClick={() => createNewsletter(false)} disabled={submitting}><FileText className="w-4 h-4 mr-1" />Brouillon</Button>
                  <Button className="flex-1" onClick={() => createNewsletter(true)} disabled={submitting}><Send className="w-4 h-4 mr-1" />Publier</Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-4">
        {[
          { label: "Articles publiés", value: posts.filter(p => p.isPublished).length, icon: Newspaper, color: "text-blue-600" },
          { label: "Podcasts", value: podcasts.length, icon: Radio, color: "text-purple-600" },
          { label: "Newsletters", value: newsletters.filter(n => n.isPublished).length, icon: Mail, color: "text-green-600" },
        ].map((s, i) => (
          <motion.div key={s.label} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.07 }}>
            <Card><CardContent className="p-5 flex items-center gap-3">
              <s.icon className={`w-6 h-6 ${s.color}`} />
              <div><p className="text-2xl font-bold">{s.value}</p><p className="text-xs text-muted-foreground">{s.label}</p></div>
            </CardContent></Card>
          </motion.div>
        ))}
      </div>

      <Tabs defaultValue="podcasts">
        <TabsList>
          <TabsTrigger value="podcasts">Podcasts</TabsTrigger>
          <TabsTrigger value="articles">Articles</TabsTrigger>
          <TabsTrigger value="newsletters">Newsletters</TabsTrigger>
          <TabsTrigger value="historique">Historique</TabsTrigger>
        </TabsList>

        <TabsContent value="podcasts" className="mt-6 space-y-3">
          {podcasts.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground"><Radio className="w-10 h-10 mx-auto mb-3 opacity-40" /><p>Aucun podcast publié.</p></div>
          ) : podcasts.map(p => (
            <div key={p.id} className="bg-card border rounded-xl p-4 flex items-center justify-between gap-4">
              <div className="flex-1 min-w-0">
                <p className="font-semibold truncate">{p.title}</p>
                <p className="text-xs text-muted-foreground mt-0.5">{p.duration || "—"} · {new Date(p.createdAt).toLocaleDateString("fr-FR")}</p>
                <audio controls className="mt-2 w-full h-8" src={p.audioUrl} />
              </div>
              <ConfirmDialog title="Supprimer ce podcast ?" description={`Le podcast "${p.title}" sera définitivement supprimé.`} onConfirm={() => deletePodcast(p.id, p.title)}>
                <Button size="sm" variant="ghost" className="text-destructive shrink-0"><Trash2 className="w-4 h-4" /></Button>
              </ConfirmDialog>
            </div>
          ))}
        </TabsContent>

        <TabsContent value="articles" className="mt-6 space-y-3">
          {posts.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground"><Newspaper className="w-10 h-10 mx-auto mb-3 opacity-40" /><p>Aucun article.</p></div>
          ) : posts.map(p => (
            <div key={p.id} className="bg-card border rounded-xl p-4 flex items-center justify-between gap-4">
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  <Badge variant={p.isPublished ? "default" : "secondary"} className="text-xs">{p.isPublished ? "Publié" : "Brouillon"}</Badge>
                  <Badge variant="outline" className="text-xs">{p.category}</Badge>
                </div>
                <p className="font-semibold truncate">{p.title}</p>
                <div className="flex items-center gap-2 mt-1 text-xs text-muted-foreground">
                  <Eye className="w-3 h-3" />{p.views} · {new Date(p.createdAt).toLocaleDateString("fr-FR")}
                </div>
              </div>
              <ConfirmDialog title="Supprimer cet article ?" description="Cette action est irréversible." onConfirm={async () => { await apiDelete(`/blog/${p.id}`); setPosts(prev => prev.filter(x => x.id !== p.id)); addToHistory("suppression", `Article supprimé : ${p.title}`); toast({ title: "Supprimé" }); }}>
                <Button size="sm" variant="ghost" className="text-destructive shrink-0"><Trash2 className="w-4 h-4" /></Button>
              </ConfirmDialog>
            </div>
          ))}
        </TabsContent>

        <TabsContent value="newsletters" className="mt-6 space-y-3">
          {newsletters.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground"><Mail className="w-10 h-10 mx-auto mb-3 opacity-40" /><p>Aucune newsletter.</p></div>
          ) : newsletters.map(nl => (
            <div key={nl.id} className="bg-card border rounded-xl p-4 flex items-center justify-between gap-4">
              <div className="flex-1 min-w-0">
                <Badge variant={nl.isPublished ? "default" : "secondary"} className="text-xs mb-1">{nl.isPublished ? "Publiée" : "Brouillon"}</Badge>
                <p className="font-semibold">{nl.title}</p>
                <p className="text-xs text-muted-foreground">{new Date(nl.createdAt).toLocaleDateString("fr-FR")}</p>
              </div>
              <div className="flex gap-1">
                {!nl.isPublished && (
                  <ConfirmDialog title="Publier cette newsletter ?" description="Elle sera envoyée aux abonnés." onConfirm={async () => { await apiPatch(`/newsletters/editions/${nl.id}/publish`, {}); setNewsletters(prev => prev.map(n => n.id === nl.id ? {...n, isPublished: true} : n)); addToHistory("newsletter", `Newsletter publiée : ${nl.title}`); toast({ title: "Publiée !" }); }}>
                    <Button size="sm" variant="outline" className="text-xs">
                      <Send className="w-3 h-3 mr-1" />Publier
                    </Button>
                  </ConfirmDialog>
                )}
                <ConfirmDialog title="Supprimer cette newsletter ?" description="Cette action est irréversible." onConfirm={async () => { await apiDelete(`/newsletters/editions/${nl.id}`); setNewsletters(prev => prev.filter(n => n.id !== nl.id)); toast({ title: "Supprimée" }); }}>
                  <Button size="sm" variant="ghost" className="text-destructive"><Trash2 className="w-3.5 h-3.5" /></Button>
                </ConfirmDialog>
              </div>
            </div>
          ))}
        </TabsContent>

        <TabsContent value="historique" className="mt-6 space-y-2">
          {history.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground"><History className="w-10 h-10 mx-auto mb-3 opacity-40" /><p>Aucun historique.</p></div>
          ) : history.map((h, i) => (
            <div key={i} className="flex items-center gap-3 p-3 bg-muted/30 rounded-lg text-sm">
              <div className={`w-2 h-2 rounded-full shrink-0 ${h.type === "suppression" ? "bg-red-400" : h.type === "podcast" ? "bg-purple-400" : "bg-blue-400"}`} />
              <span className="flex-1">{h.description}</span>
              <span className="text-xs text-muted-foreground">{new Date(h.date).toLocaleDateString("fr-FR")}</span>
            </div>
          ))}
        </TabsContent>
      </Tabs>

      <MessagingPanel open={messagingOpen} onOpenChange={setMessagingOpen} />
    </div>
  );
}
