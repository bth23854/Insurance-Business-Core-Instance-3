import { useState, useEffect } from "react";
import { Link } from "wouter";
import { motion, AnimatePresence } from "framer-motion";
import { apiGet } from "@/hooks/use-api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Search, Eye, BookOpen, User, Calendar, TrendingUp, ArrowRight } from "lucide-react";

interface Post {
  id: number; title: string; excerpt?: string; category: string; tags?: string;
  authorName: string; authorProfileType: string; views: number; publishedAt: string;
}

const CATEGORIES = ["assurance", "réglementation", "actualités", "conseils", "formations", "entreprises", "vie"];

const CATEGORY_COLORS: Record<string, string> = {
  assurance: "bg-blue-100 text-blue-700 border-blue-200",
  réglementation: "bg-purple-100 text-purple-700 border-purple-200",
  actualités: "bg-orange-100 text-orange-700 border-orange-200",
  conseils: "bg-green-100 text-green-700 border-green-200",
  formations: "bg-teal-100 text-teal-700 border-teal-200",
  entreprises: "bg-indigo-100 text-indigo-700 border-indigo-200",
  vie: "bg-rose-100 text-rose-700 border-rose-200",
  législation: "bg-violet-100 text-violet-700 border-violet-200",
};

function PostSkeleton() {
  return (
    <div className="bg-card border border-border rounded-2xl overflow-hidden flex flex-col">
      <Skeleton className="h-44 w-full rounded-none" />
      <div className="p-5 flex-1 flex flex-col gap-3">
        <Skeleton className="h-5 w-20 rounded-full" />
        <Skeleton className="h-6 w-full" />
        <Skeleton className="h-4 w-3/4" />
        <Skeleton className="h-4 w-1/2" />
        <div className="flex justify-between mt-auto pt-3 border-t border-border">
          <Skeleton className="h-3 w-20" />
          <Skeleton className="h-3 w-16" />
        </div>
      </div>
    </div>
  );
}

export default function Blog() {
  const [posts, setPosts] = useState<Post[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("all");
  const [page, setPage] = useState(1);

  useEffect(() => {
    loadPosts();
  }, [category, page]);

  async function loadPosts() {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page: String(page), limit: "9" });
      if (category !== "all") params.set("category", category);
      if (search) params.set("search", search);
      const data: any = await apiGet(`/blog?${params}`);
      setPosts(data.data || []);
      setTotal(data.total || 0);
    } catch { setPosts([]); }
    finally { setLoading(false); }
  }

  const totalPages = Math.ceil(total / 9);

  return (
    <div className="min-h-screen">
      {/* Hero */}
      <section className="relative bg-gradient-to-br from-primary/10 via-background to-blue-50/40 py-16 border-b border-border overflow-hidden">
        <div className="absolute inset-0 pointer-events-none">
          {[...Array(4)].map((_, i) => (
            <motion.div
              key={i}
              className="absolute rounded-full bg-primary/5"
              style={{ width: 120 + i * 60, height: 120 + i * 60, right: `${5 + i * 12}%`, top: `${10 + i * 15}%` }}
              animate={{ y: [0, -12, 0], opacity: [0.5, 0.8, 0.5] }}
              transition={{ duration: 4 + i, repeat: Infinity, delay: i * 0.7 }}
            />
          ))}
        </div>
        <div className="container mx-auto px-4 relative z-10">
          <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ type: "spring", stiffness: 200 }}>
            <div className="flex items-center gap-3 mb-3">
              <motion.div
                className="bg-primary/10 p-3 rounded-2xl"
                whileHover={{ scale: 1.1, rotate: -5 }}
                transition={{ type: "spring", stiffness: 300 }}
              >
                <BookOpen className="w-7 h-7 text-primary" />
              </motion.div>
              <div>
                <h1 className="text-3xl md:text-4xl font-extrabold">Blog InsuranceCore</h1>
                <p className="text-muted-foreground mt-1 text-sm flex items-center gap-1">
                  <TrendingUp className="w-3.5 h-3.5 text-primary" />
                  Actualités & analyses du secteur assurance au Cameroun
                </p>
              </div>
            </div>
            <p className="text-muted-foreground max-w-xl">
              Articles, analyses réglementaires et conseils pratiques rédigés par nos experts certifiés CIMA.
            </p>
          </motion.div>

          {/* Category pills */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.15 }}
            className="mt-6 flex flex-wrap gap-2"
          >
            {["all", ...CATEGORIES].map((cat, i) => (
              <motion.button
                key={cat}
                onClick={() => { setCategory(cat); setPage(1); }}
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all capitalize border ${
                  category === cat
                    ? "bg-primary text-white shadow-sm shadow-primary/30 border-primary"
                    : "bg-card border-border hover:border-primary/40 hover:text-primary text-foreground/70"
                }`}
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.04 }}
              >
                {cat === "all" ? "Tous" : cat}
              </motion.button>
            ))}
          </motion.div>
        </div>
      </section>

      <div className="container mx-auto px-4 py-10">
        {/* Search row */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex flex-col sm:flex-row gap-3 mb-8"
        >
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              className="pl-10 bg-card border-border/60 focus:border-primary/50"
              placeholder="Rechercher un article..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && loadPosts()}
            />
          </div>
          <Button onClick={loadPosts} variant="outline" className="gap-2">
            <Search className="w-4 h-4" />Rechercher
          </Button>
        </motion.div>

        {!loading && (
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="text-sm text-muted-foreground mb-6"
          >
            {total} article{total !== 1 ? "s" : ""} trouvé{total !== 1 ? "s" : ""}
            {category !== "all" && <span> dans <span className="text-primary capitalize font-medium">«{category}»</span></span>}
          </motion.p>
        )}

        {/* Posts grid */}
        <AnimatePresence mode="wait">
          {loading ? (
            <motion.div
              key="skeletons"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
            >
              {[...Array(6)].map((_, i) => <PostSkeleton key={i} />)}
            </motion.div>
          ) : posts.length === 0 ? (
            <motion.div
              key="empty"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="text-center py-24"
            >
              <BookOpen className="w-14 h-14 text-muted-foreground mx-auto mb-4 opacity-30" />
              <p className="text-muted-foreground text-lg font-medium">Aucun article trouvé</p>
              <p className="text-sm text-muted-foreground/70 mt-1">Essayez une autre catégorie ou un autre terme de recherche</p>
              <Button variant="outline" className="mt-4" onClick={() => { setCategory("all"); setSearch(""); }}>
                Réinitialiser les filtres
              </Button>
            </motion.div>
          ) : (
            <motion.div
              key={`posts-${category}-${page}`}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
            >
              {posts.map((post, i) => (
                <motion.div
                  key={post.id}
                  initial={{ opacity: 0, y: 24 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.07, type: "spring", stiffness: 200, damping: 20 }}
                >
                  <Link href={`/blog/${post.id}`}>
                    <div className="bg-card border border-border/60 rounded-2xl overflow-hidden hover:shadow-xl hover:shadow-primary/5 hover:border-primary/30 hover:-translate-y-1 transition-all duration-300 cursor-pointer group h-full flex flex-col">
                      <div className="relative bg-gradient-to-br from-primary/10 via-blue-50/60 to-primary/5 h-44 flex items-center justify-center overflow-hidden">
                        <motion.div
                          className="absolute inset-0 bg-gradient-to-br from-primary/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300"
                        />
                        <motion.div
                          whileHover={{ scale: 1.15, rotate: -5 }}
                          transition={{ type: "spring", stiffness: 300 }}
                        >
                          <BookOpen className="w-12 h-12 text-primary/40 group-hover:text-primary/70 transition-colors duration-300" />
                        </motion.div>
                        <div className="absolute top-3 left-3">
                          <span className={`text-xs font-semibold px-2.5 py-1 rounded-full border capitalize ${CATEGORY_COLORS[post.category] || "bg-muted text-muted-foreground border-border"}`}>
                            {post.category}
                          </span>
                        </div>
                      </div>
                      <div className="p-5 flex-1 flex flex-col">
                        <h3 className="font-bold text-lg mb-2 group-hover:text-primary transition-colors line-clamp-2 leading-snug">
                          {post.title}
                        </h3>
                        {post.excerpt && (
                          <p className="text-muted-foreground text-sm line-clamp-2 mb-4 flex-1 leading-relaxed">
                            {post.excerpt}
                          </p>
                        )}
                        <div className="flex items-center justify-between text-xs text-muted-foreground mt-auto pt-3 border-t border-border/60">
                          <span className="flex items-center gap-1.5">
                            <div className="w-5 h-5 rounded-full bg-primary/10 flex items-center justify-center">
                              <User className="w-3 h-3 text-primary" />
                            </div>
                            {post.authorName}
                          </span>
                          <div className="flex items-center gap-3">
                            <span className="flex items-center gap-1"><Eye className="w-3 h-3" />{post.views}</span>
                            <span className="flex items-center gap-1">
                              <Calendar className="w-3 h-3" />
                              {new Date(post.publishedAt).toLocaleDateString("fr-FR")}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </Link>
                </motion.div>
              ))}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Pagination */}
        {totalPages > 1 && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="flex justify-center items-center gap-2 mt-10"
          >
            <Button variant="outline" disabled={page === 1} onClick={() => setPage(p => p - 1)}>
              ← Précédent
            </Button>
            <div className="flex items-center gap-1">
              {[...Array(totalPages)].map((_, i) => (
                <button
                  key={i}
                  onClick={() => setPage(i + 1)}
                  className={`w-8 h-8 rounded-lg text-sm font-medium transition-all ${
                    page === i + 1
                      ? "bg-primary text-white shadow-sm"
                      : "hover:bg-muted text-muted-foreground"
                  }`}
                >
                  {i + 1}
                </button>
              ))}
            </div>
            <Button variant="outline" disabled={page >= totalPages} onClick={() => setPage(p => p + 1)}>
              Suivant →
            </Button>
          </motion.div>
        )}
      </div>
    </div>
  );
}
