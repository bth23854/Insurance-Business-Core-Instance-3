import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { useAuth } from "@/hooks/use-auth";
import { apiGet, apiPost, apiDelete, apiPatch } from "@/hooks/use-api";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Plus, Eye, Trash2, FileText, PenTool, Send, Mail, MessageSquare, History } from "lucide-react";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { MessagingPanel } from "@/components/messaging-panel";

interface Post { id: number; title: string; category: string; isPublished: boolean; views: number; createdAt: string; }
interface Newsletter { id: number; title: string; isPublished: boolean; createdAt: string; }
interface ForumTopic { id: number; title: string; category: string; repliesCount: number; createdAt: string; }
interface HistItem { type: string; description: string; date: string; }

const BLOG_CATS = ["assurance", "réglementation", "actualités", "conseils", "formations", "entreprises"];
const FORUM_CATS = ["general", "assurance-vie", "automobile", "sante", "formation", "regulation"];

export default function BloggueurDashboard() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [posts, setPosts] = useState<Post[]>([]);
  const [newsletters, setNewsletters] = useState<Newsletter[]>([]);
  const [forums, setForums] = useState<ForumTopic[]>([]);
  const [history, setHistory] = useState<HistItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [postDialog, setPostDialog] = useState(false);
  const [nlDialog, setNlDialog] = useState(false);
  const [forumDialog, setForumDialog] = useState(false);
  const [messagingOpen, setMessagingOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [postForm, setPostForm] = useState({ title: "", content: "", excerpt: "", category: "assurance" });
  const [nlForm, setNlForm] = useState({ title: "", content: "", excerpt: "" });
  const [forumForm, setForumForm] = useState({ title: "", content: "", category: "general" });

  useEffect(() => {
    Promise.all([
      apiGet<Post[]>("/blog/my").catch(() => []),
      apiGet<Newsletter[]>("/newsletters/mes-editions").catch(() => []),
      apiGet<{ data: ForumTopic[] }>("/forums").catch(() => ({ data: [] })),
    ]).then(([ps, nls, fms]) => {
      setPosts(ps);
      setNewsletters(nls);
      setForums(fms.data.filter((f: any) => f.authorId === user?.id || f.authorName === user?.name));
    }).finally(() => setLoading(false));
  }, [user]);

  function addHist(type: string, description: string) {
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
      setPostForm({ title: "", content: "", excerpt: "", category: "assurance" });
      addHist("article", `Article ${publish ? "publié" : "sauvegardé"} : ${post.title}`);
      toast({ title: publish ? "Article publié !" : "Brouillon enregistré" });
    } catch (e: any) { toast({ variant: "destructive", title: "Erreur", description: e.message }); }
    finally { setSubmitting(false); }
  }

  async function createNewsletter(publish: boolean) {
    if (!nlForm.title || !nlForm.content) { toast({ variant: "destructive", title: "Champs requis" }); return; }
    setSubmitting(true);
    try {
      const nl = await apiPost<Newsletter>("/newsletters/editions", { ...nlForm, isPublished: publish });
      if (publish && !nl.isPublished) await apiPatch(`/newsletters/editions/${nl.id}/publish`, {}).catch(() => {});
      setNewsletters(prev => [{ ...nl, isPublished: publish }, ...prev]);
      setNlDialog(false);
      setNlForm({ title: "", content: "", excerpt: "" });
      addHist("newsletter", `Newsletter ${publish ? "publiée" : "sauvegardée"} : ${nl.title}`);
      toast({ title: publish ? "Newsletter publiée !" : "Brouillon enregistré" });
    } catch (e: any) { toast({ variant: "destructive", title: "Erreur", description: e.message }); }
    finally { setSubmitting(false); }
  }

  async function createForum() {
    if (!forumForm.title || !forumForm.content) { toast({ variant: "destructive", title: "Champs requis" }); return; }
    setSubmitting(true);
    try {
      const topic = await apiPost<ForumTopic>("/forums", forumForm);
      setForums(prev => [topic, ...prev]);
      setForumDialog(false);
      setForumForm({ title: "", content: "", category: "general" });
      addHist("forum", `Forum créé : ${topic.title}`);
      toast({ title: "Forum créé !" });
    } catch (e: any) { toast({ variant: "destructive", title: "Erreur", description: e.message }); }
    finally { setSubmitting(false); }
  }

  return (
    <div className="space-y-8">
      <div className="flex items-end justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-3xl font-bold mb-1">Espace Blogueur</h1>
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
                  {BLOG_CATS.map(c => <option key={c}>{c}</option>)}
                </select>
                <Input placeholder="Résumé" value={postForm.excerpt} onChange={e => setPostForm({...postForm, excerpt: e.target.value})} />
                <Textarea rows={8} placeholder="Contenu *" value={postForm.content} onChange={e => setPostForm({...postForm, content: e.target.value})} />
                <div className="flex gap-2">
                  <Button variant="outline" className="flex-1" onClick={() => createPost(false)} disabled={submitting}><FileText className="w-4 h-4 mr-1" />Brouillon</Button>
                  <Button className="flex-1" onClick={() => createPost(true)} disabled={submitting}><Send className="w-4 h-4 mr-1" />Publier</Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>
          <Dialog open={nlDialog} onOpenChange={setNlDialog}>
            <DialogTrigger asChild><Button size="sm"><Mail className="w-4 h-4 mr-1" />Newsletter</Button></DialogTrigger>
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
          <Dialog open={forumDialog} onOpenChange={setForumDialog}>
            <DialogTrigger asChild><Button variant="outline" size="sm"><MessageSquare className="w-4 h-4 mr-1" />Forum</Button></DialogTrigger>
            <DialogContent className="max-w-lg">
              <DialogHeader><DialogTitle>Créer un forum</DialogTitle></DialogHeader>
              <div className="space-y-3 mt-2">
                <Input placeholder="Titre du forum *" value={forumForm.title} onChange={e => setForumForm({...forumForm, title: e.target.value})} />
                <select className="w-full border rounded-lg px-3 py-2 text-sm bg-background" value={forumForm.category} onChange={e => setForumForm({...forumForm, category: e.target.value})}>
                  {FORUM_CATS.map(c => <option key={c}>{c}</option>)}
                </select>
                <Textarea rows={4} placeholder="Description du forum *" value={forumForm.content} onChange={e => setForumForm({...forumForm, content: e.target.value})} />
                <Button className="w-full" onClick={createForum} disabled={submitting}>Créer le forum</Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-4">
        {[
          { label: "Articles publiés", value: posts.filter(p => p.isPublished).length, icon: PenTool, color: "text-orange-600" },
          { label: "Newsletters", value: newsletters.filter(n => n.isPublished).length, icon: Mail, color: "text-blue-600" },
          { label: "Forums créés", value: forums.length, icon: MessageSquare, color: "text-purple-600" },
        ].map((s, i) => (
          <motion.div key={s.label} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.07 }}>
            <Card><CardContent className="p-5 flex items-center gap-3">
              <s.icon className={`w-6 h-6 ${s.color}`} />
              <div><p className="text-2xl font-bold">{s.value}</p><p className="text-xs text-muted-foreground">{s.label}</p></div>
            </CardContent></Card>
          </motion.div>
        ))}
      </div>

      <Tabs defaultValue="articles">
        <TabsList>
          <TabsTrigger value="articles">Articles ({posts.length})</TabsTrigger>
          <TabsTrigger value="newsletters">Newsletters ({newsletters.length})</TabsTrigger>
          <TabsTrigger value="forums">Forums ({forums.length})</TabsTrigger>
          <TabsTrigger value="historique">Historique</TabsTrigger>
        </TabsList>

        <TabsContent value="articles" className="mt-6 space-y-3">
          {posts.length === 0 ? <div className="text-center py-12 text-muted-foreground"><PenTool className="w-10 h-10 mx-auto mb-3 opacity-40" /><p>Aucun article.</p></div>
          : posts.map(p => (
            <div key={p.id} className="bg-card border rounded-xl p-4 flex items-center justify-between gap-4">
              <div className="flex-1 min-w-0">
                <div className="flex gap-2 mb-1"><Badge variant={p.isPublished ? "default" : "secondary"} className="text-xs">{p.isPublished ? "Publié" : "Brouillon"}</Badge><Badge variant="outline" className="text-xs">{p.category}</Badge></div>
                <p className="font-semibold truncate">{p.title}</p>
                <div className="flex items-center gap-2 mt-1 text-xs text-muted-foreground"><Eye className="w-3 h-3" />{p.views} · {new Date(p.createdAt).toLocaleDateString("fr-FR")}</div>
              </div>
              <ConfirmDialog title="Supprimer cet article ?" description="Cette action est irréversible." onConfirm={async () => { await apiDelete(`/blog/${p.id}`); setPosts(prev => prev.filter(x => x.id !== p.id)); addHist("suppression", `Article supprimé : ${p.title}`); toast({ title: "Supprimé" }); }}>
                <Button size="sm" variant="ghost" className="text-destructive shrink-0"><Trash2 className="w-4 h-4" /></Button>
              </ConfirmDialog>
            </div>
          ))}
        </TabsContent>

        <TabsContent value="newsletters" className="mt-6 space-y-3">
          {newsletters.length === 0 ? <div className="text-center py-12 text-muted-foreground"><Mail className="w-10 h-10 mx-auto mb-3 opacity-40" /><p>Aucune newsletter.</p></div>
          : newsletters.map(nl => (
            <div key={nl.id} className="bg-card border rounded-xl p-4 flex items-center justify-between gap-4">
              <div className="flex-1 min-w-0">
                <Badge variant={nl.isPublished ? "default" : "secondary"} className="text-xs mb-1">{nl.isPublished ? "Publiée" : "Brouillon"}</Badge>
                <p className="font-semibold">{nl.title}</p>
                <p className="text-xs text-muted-foreground">{new Date(nl.createdAt).toLocaleDateString("fr-FR")}</p>
              </div>
              <div className="flex gap-1">
                {!nl.isPublished && (
                  <ConfirmDialog title="Publier cette newsletter ?" description="Elle sera envoyée aux abonnés." onConfirm={async () => { await apiPatch(`/newsletters/editions/${nl.id}/publish`, {}); setNewsletters(prev => prev.map(n => n.id === nl.id ? {...n, isPublished: true} : n)); addHist("newsletter", `Newsletter publiée : ${nl.title}`); toast({ title: "Publiée !" }); }}>
                    <Button size="sm" variant="outline" className="text-xs"><Send className="w-3 h-3 mr-1" />Publier</Button>
                  </ConfirmDialog>
                )}
                <ConfirmDialog title="Supprimer cette newsletter ?" description="Action irréversible." onConfirm={async () => { await apiDelete(`/newsletters/editions/${nl.id}`); setNewsletters(prev => prev.filter(n => n.id !== nl.id)); toast({ title: "Supprimée" }); }}>
                  <Button size="sm" variant="ghost" className="text-destructive"><Trash2 className="w-3.5 h-3.5" /></Button>
                </ConfirmDialog>
              </div>
            </div>
          ))}
        </TabsContent>

        <TabsContent value="forums" className="mt-6 space-y-3">
          {forums.length === 0 ? <div className="text-center py-12 text-muted-foreground"><MessageSquare className="w-10 h-10 mx-auto mb-3 opacity-40" /><p>Aucun forum créé.</p></div>
          : forums.map(f => (
            <div key={f.id} className="bg-card border rounded-xl p-4 flex items-center justify-between gap-4">
              <div className="flex-1 min-w-0">
                <p className="font-semibold truncate">{f.title}</p>
                <div className="flex gap-2 mt-1 text-xs text-muted-foreground"><Badge variant="outline" className="text-xs">{f.category}</Badge><span>{f.repliesCount} réponse{f.repliesCount > 1 ? "s" : ""}</span></div>
              </div>
              <ConfirmDialog title="Supprimer ce forum ?" description="Toutes les réponses seront supprimées." onConfirm={async () => { await apiDelete(`/forums/${f.id}`); setForums(prev => prev.filter(x => x.id !== f.id)); addHist("suppression", `Forum supprimé : ${f.title}`); toast({ title: "Supprimé" }); }}>
                <Button size="sm" variant="ghost" className="text-destructive shrink-0"><Trash2 className="w-4 h-4" /></Button>
              </ConfirmDialog>
            </div>
          ))}
        </TabsContent>

        <TabsContent value="historique" className="mt-6 space-y-2">
          {history.length === 0 ? <div className="text-center py-12 text-muted-foreground"><History className="w-10 h-10 mx-auto mb-3 opacity-40" /><p>Aucun historique.</p></div>
          : history.map((h, i) => (
            <div key={i} className="flex items-center gap-3 p-3 bg-muted/30 rounded-lg text-sm">
              <div className={`w-2 h-2 rounded-full shrink-0 ${h.type === "suppression" ? "bg-red-400" : h.type === "newsletter" ? "bg-blue-400" : "bg-green-400"}`} />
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
