import { useState, useEffect } from "react";
import { Link, useParams } from "wouter";
import { motion } from "framer-motion";
import { useAuth } from "@/hooks/use-auth";
import { useToast } from "@/hooks/use-toast";
import { apiGet, apiPost } from "@/hooks/use-api";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { ArrowLeft, MessageSquare, User, Clock, CheckCircle2 } from "lucide-react";

interface Topic {
  id: number; title: string; content: string; category: string;
  authorName: string; views: number; repliesCount: number; createdAt: string;
}
interface Post {
  id: number; content: string; authorName: string; isAnswer: boolean; createdAt: string;
}

export default function ForumTopic() {
  const params = useParams() as { id: string };
  const { isAuthenticated } = useAuth();
  const { toast } = useToast();
  const [topic, setTopic] = useState<Topic | null>(null);
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [reply, setReply] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (params.id) {
      apiGet<{ topic: Topic; posts: Post[] }>(`/forums/${params.id}`)
        .then((data) => { setTopic(data.topic); setPosts(data.posts); })
        .catch(() => {})
        .finally(() => setLoading(false));
    }
  }, [params.id]);

  async function submitReply() {
    if (!reply.trim()) return;
    setSubmitting(true);
    try {
      const post = await apiPost<Post>(`/forums/${params.id}/posts`, { content: reply });
      setPosts((prev) => [...prev, post]);
      setReply("");
      toast({ title: "Réponse publiée" });
    } catch (e: any) {
      toast({ variant: "destructive", title: "Erreur", description: e.message });
    } finally { setSubmitting(false); }
  }

  if (loading) return <div className="container mx-auto px-4 py-12 text-center text-muted-foreground">Chargement...</div>;
  if (!topic) return <div className="container mx-auto px-4 py-12 text-center">Sujet introuvable</div>;

  return (
    <div className="container mx-auto px-4 py-12 max-w-4xl">
      <Link href="/forums">
        <Button variant="ghost" size="sm" className="mb-6">
          <ArrowLeft className="w-4 h-4 mr-2" /> Retour aux forums
        </Button>
      </Link>

      {/* Topic */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="bg-card border border-border rounded-2xl p-6 mb-6">
        <div className="flex items-center gap-2 mb-3">
          <span className="text-xs bg-primary/10 text-primary px-2 py-0.5 rounded-full">{topic.category}</span>
        </div>
        <h1 className="text-2xl font-bold mb-4">{topic.title}</h1>
        <p className="text-foreground/80 leading-relaxed whitespace-pre-wrap">{topic.content}</p>
        <div className="flex items-center gap-4 mt-4 pt-4 border-t border-border text-xs text-muted-foreground">
          <span className="flex items-center gap-1"><User className="w-3 h-3" />{topic.authorName}</span>
          <span className="flex items-center gap-1"><Clock className="w-3 h-3" />{new Date(topic.createdAt).toLocaleDateString("fr-FR")}</span>
          <span className="flex items-center gap-1"><MessageSquare className="w-3 h-3" />{topic.repliesCount} réponses</span>
        </div>
      </motion.div>

      {/* Replies */}
      {posts.length > 0 && (
        <div className="space-y-4 mb-8">
          <h2 className="font-bold text-lg">{posts.length} réponse{posts.length > 1 ? "s" : ""}</h2>
          {posts.map((post, i) => (
            <motion.div key={post.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }}
              className={`bg-card border rounded-xl p-4 ${post.isAnswer ? "border-green-400 bg-green-50/30" : "border-border"}`}>
              {post.isAnswer && (
                <div className="flex items-center gap-1.5 text-green-600 text-xs font-medium mb-2">
                  <CheckCircle2 className="w-3.5 h-3.5" /> Meilleure réponse
                </div>
              )}
              <p className="text-foreground/80 leading-relaxed whitespace-pre-wrap">{post.content}</p>
              <div className="flex items-center gap-4 mt-3 text-xs text-muted-foreground">
                <span className="flex items-center gap-1"><User className="w-3 h-3" />{post.authorName}</span>
                <span className="flex items-center gap-1"><Clock className="w-3 h-3" />{new Date(post.createdAt).toLocaleDateString("fr-FR")}</span>
              </div>
            </motion.div>
          ))}
        </div>
      )}

      {/* Reply form */}
      {isAuthenticated ? (
        <div className="bg-card border border-border rounded-2xl p-6">
          <h3 className="font-bold mb-4">Votre réponse</h3>
          <Textarea rows={5} placeholder="Rédigez votre réponse..." value={reply} onChange={(e) => setReply(e.target.value)} className="mb-4" />
          <Button onClick={submitReply} disabled={submitting || !reply.trim()}>
            {submitting ? "Publication..." : "Publier la réponse"}
          </Button>
        </div>
      ) : (
        <div className="bg-primary/5 border border-primary/20 rounded-xl p-6 text-center">
          <p className="text-muted-foreground mb-4">Connectez-vous pour participer à la discussion</p>
          <Link href="/connexion"><Button>Se connecter</Button></Link>
        </div>
      )}
    </div>
  );
}
