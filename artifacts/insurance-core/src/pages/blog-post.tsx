import { useState, useEffect } from "react";
import { Link, useParams } from "wouter";
import { motion } from "framer-motion";
import { apiGet } from "@/hooks/use-api";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ArrowLeft, Eye, User, Calendar, Tag } from "lucide-react";

interface Post {
  id: number; title: string; content: string; excerpt?: string; category: string;
  tags?: string; authorName: string; authorProfileType: string; views: number; publishedAt: string;
}

export default function BlogPost() {
  const params = useParams() as { id: string };
  const [post, setPost] = useState<Post | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (params.id) {
      apiGet<Post>(`/blog/${params.id}`)
        .then(setPost).catch(() => {}).finally(() => setLoading(false));
    }
  }, [params.id]);

  if (loading) return <div className="container mx-auto px-4 py-12 text-center text-muted-foreground">Chargement...</div>;
  if (!post) return (
    <div className="container mx-auto px-4 py-12 text-center">
      <p className="text-muted-foreground mb-4">Article introuvable</p>
      <Link href="/blog"><Button variant="outline"><ArrowLeft className="w-4 h-4 mr-2" />Retour au blog</Button></Link>
    </div>
  );

  return (
    <div className="container mx-auto px-4 py-12 max-w-3xl">
      <Link href="/blog">
        <Button variant="ghost" size="sm" className="mb-8"><ArrowLeft className="w-4 h-4 mr-2" />Retour au blog</Button>
      </Link>
      <motion.article initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
        <div className="flex items-center gap-2 mb-4 flex-wrap">
          <Badge variant="secondary">{post.category}</Badge>
          {post.tags?.split(",").map((t) => (
            <Badge key={t} variant="outline" className="flex items-center gap-1">
              <Tag className="w-2.5 h-2.5" />{t.trim()}
            </Badge>
          ))}
        </div>
        <h1 className="text-3xl md:text-4xl font-extrabold mb-6 leading-tight">{post.title}</h1>
        <div className="flex items-center gap-4 text-sm text-muted-foreground mb-8 pb-6 border-b border-border">
          <span className="flex items-center gap-1.5"><User className="w-4 h-4" />{post.authorName}</span>
          <span className="flex items-center gap-1.5"><Calendar className="w-4 h-4" />{new Date(post.publishedAt).toLocaleDateString("fr-FR")}</span>
          <span className="flex items-center gap-1.5"><Eye className="w-4 h-4" />{post.views} vues</span>
        </div>
        {post.excerpt && (
          <p className="text-lg text-muted-foreground italic border-l-4 border-primary pl-4 mb-8">{post.excerpt}</p>
        )}
        <div className="prose prose-slate max-w-none text-foreground/85 leading-relaxed whitespace-pre-wrap">
          {post.content}
        </div>
      </motion.article>
    </div>
  );
}
