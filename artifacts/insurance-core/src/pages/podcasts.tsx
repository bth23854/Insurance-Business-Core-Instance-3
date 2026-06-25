import { useState, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useGetPodcasts } from "@workspace/api-client-react";
import { useAuth } from "@/hooks/use-auth";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { PlayCircle, Mic, Search, Upload, Clock, User, Plus, Music2, Radio, CheckCircle2 } from "lucide-react";

function PodcastSkeleton() {
  return (
    <div className="bg-card border border-border rounded-2xl overflow-hidden flex flex-col sm:flex-row">
      <Skeleton className="sm:w-36 h-32 sm:h-auto rounded-none" />
      <div className="p-5 flex-1 flex flex-col gap-3">
        <Skeleton className="h-5 w-8 rounded-full" />
        <Skeleton className="h-6 w-3/4" />
        <Skeleton className="h-4 w-1/2" />
        <Skeleton className="h-4 w-1/3" />
        <Skeleton className="h-9 w-full rounded-lg mt-2" />
      </div>
    </div>
  );
}

export default function Podcasts() {
  const { isAuthenticated } = useAuth();
  const { toast } = useToast();
  const { data: podcasts = [], isLoading } = useGetPodcasts();
  const [search, setSearch] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [form, setForm] = useState({ title: "", description: "", author: "" });
  const [audioFile, setAudioFile] = useState<File | null>(null);
  const [audioDuration, setAudioDuration] = useState<string | null>(null);

  const filtered = search
    ? podcasts.filter((p) =>
        p.title.toLowerCase().includes(search.toLowerCase()) ||
        p.author?.toLowerCase().includes(search.toLowerCase())
      )
    : podcasts;

  function handleAudioChange(file: File | null) {
    setAudioFile(file);
    setAudioDuration(null);
    if (file) {
      const url = URL.createObjectURL(file);
      const audio = new Audio(url);
      audio.addEventListener("loadedmetadata", () => {
        const secs = Math.round(audio.duration);
        const m = Math.floor(secs / 60);
        const s = secs % 60;
        setAudioDuration(`${m}min ${s.toString().padStart(2, "0")}s`);
        URL.revokeObjectURL(url);
      });
    }
  }

  async function submitPodcast() {
    if (!form.title || !audioFile) {
      toast({ variant: "destructive", title: "Erreur", description: "Titre et fichier audio requis" });
      return;
    }
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("audio", audioFile);
      fd.append("title", form.title);
      fd.append("description", form.description);
      fd.append("author", form.author);
      if (audioDuration) fd.append("duration", audioDuration);
      const res = await fetch("/api/podcasts", {
        method: "POST",
        headers: { Authorization: `Bearer ${localStorage.getItem("insurancecore_token")}` },
        body: fd,
      });
      if (!res.ok) throw new Error((await res.json()).error);
      toast({ title: "Podcast publié !", description: "Votre épisode est maintenant disponible." });
      setDialogOpen(false);
      setForm({ title: "", description: "", author: "" });
      setAudioFile(null);
      setAudioDuration(null);
    } catch (e: any) {
      toast({ variant: "destructive", title: "Erreur", description: e.message });
    } finally {
      setUploading(false);
    }
  }

  return (
    <div className="min-h-screen">
      {/* Hero */}
      <section className="relative bg-gradient-to-br from-purple-50/50 via-background to-primary/5 py-16 border-b border-border overflow-hidden">
        <div className="absolute inset-0 pointer-events-none">
          {[...Array(5)].map((_, i) => (
            <motion.div
              key={i}
              className="absolute rounded-full bg-purple-200/30"
              style={{ width: 60 + i * 50, height: 60 + i * 50, left: `${5 + i * 18}%`, bottom: `${10 + i * 10}%` }}
              animate={{ y: [0, -15, 0], scale: [1, 1.08, 1] }}
              transition={{ duration: 3.5 + i * 0.5, repeat: Infinity, delay: i * 0.4 }}
            />
          ))}
        </div>
        <div className="container mx-auto px-4 relative z-10">
          <div className="flex items-end justify-between gap-4 flex-wrap">
            <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ type: "spring", stiffness: 200 }}>
              <div className="flex items-center gap-3 mb-3">
                <motion.div
                  className="bg-primary/10 p-3 rounded-2xl"
                  animate={{ scale: [1, 1.08, 1] }}
                  transition={{ duration: 2, repeat: Infinity }}
                >
                  <Mic className="w-7 h-7 text-primary" />
                </motion.div>
                <div>
                  <h1 className="text-3xl md:text-4xl font-extrabold">Podcasts Éducatifs</h1>
                  <p className="text-muted-foreground text-sm mt-1 flex items-center gap-1.5">
                    <Radio className="w-3.5 h-3.5 text-primary" />
                    Experts de l'assurance au Cameroun
                  </p>
                </div>
              </div>
              <p className="text-muted-foreground max-w-xl">
                Analyses approfondies, interviews d'experts et conseils pratiques sur l'assurance, le droit et la finance en zone CIMA.
              </p>
            </motion.div>

            {isAuthenticated && (
              <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
                <DialogTrigger asChild>
                  <motion.div whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}>
                    <Button className="shadow-sm shadow-primary/30">
                      <Plus className="w-4 h-4 mr-2" />Publier un épisode
                    </Button>
                  </motion.div>
                </DialogTrigger>
                <DialogContent className="max-w-md">
                  <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                      <Mic className="w-5 h-5 text-primary" />Publier un podcast
                    </DialogTitle>
                  </DialogHeader>
                  <div className="space-y-4 mt-2">
                    <Input
                      placeholder="Titre de l'épisode *"
                      value={form.title}
                      onChange={(e) => setForm({ ...form, title: e.target.value })}
                    />
                    <Input
                      placeholder="Auteur / Présentateur"
                      value={form.author}
                      onChange={(e) => setForm({ ...form, author: e.target.value })}
                    />
                    <Input
                      placeholder="Description courte"
                      value={form.description}
                      onChange={(e) => setForm({ ...form, description: e.target.value })}
                    />
                    <label className={`flex flex-col items-center justify-center gap-2 border-2 border-dashed rounded-xl p-6 cursor-pointer transition-all ${
                      audioFile ? "border-green-400 bg-green-50/50" : "border-border hover:border-primary/50 hover:bg-muted/30"
                    }`}>
                      {audioFile ? (
                        <>
                          <CheckCircle2 className="w-6 h-6 text-green-600" />
                          <span className="text-sm font-medium text-green-700">{audioFile.name}</span>
                          {audioDuration && (
                            <span className="flex items-center gap-1 text-xs text-green-600 bg-green-100 px-2 py-0.5 rounded-full">
                              <Clock className="w-3 h-3" />Durée calculée : {audioDuration}
                            </span>
                          )}
                        </>
                      ) : (
                        <>
                          <Upload className="w-6 h-6 text-muted-foreground" />
                          <span className="text-sm text-muted-foreground text-center">
                            Cliquez pour choisir un fichier audio
                            <br /><span className="text-xs opacity-70">MP3, WAV, M4A, OGG</span>
                          </span>
                        </>
                      )}
                      <input
                        type="file"
                        accept="audio/*"
                        className="hidden"
                        onChange={(e) => handleAudioChange(e.target.files?.[0] || null)}
                      />
                    </label>
                    <Button className="w-full" onClick={submitPodcast} disabled={uploading}>
                      {uploading ? (
                        <span className="flex items-center gap-2">
                          <motion.div
                            animate={{ rotate: 360 }}
                            transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                            className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full"
                          />
                          Publication en cours...
                        </span>
                      ) : "Publier l'épisode"}
                    </Button>
                  </div>
                </DialogContent>
              </Dialog>
            )}
          </div>
        </div>
      </section>

      <div className="container mx-auto px-4 py-10">
        {/* Search */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="relative max-w-lg mb-8"
        >
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            className="pl-10 bg-card border-border/60 focus:border-primary/50"
            placeholder="Rechercher un épisode..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </motion.div>

        <AnimatePresence mode="wait">
          {isLoading ? (
            <motion.div
              key="skeletons"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="grid grid-cols-1 md:grid-cols-2 gap-6"
            >
              {[...Array(4)].map((_, i) => <PodcastSkeleton key={i} />)}
            </motion.div>
          ) : filtered.length === 0 ? (
            <motion.div
              key="empty"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="text-center py-24"
            >
              <motion.div
                animate={{ scale: [1, 1.1, 1] }}
                transition={{ duration: 2, repeat: Infinity }}
              >
                <PlayCircle className="w-14 h-14 text-muted-foreground mx-auto mb-4 opacity-30" />
              </motion.div>
              <p className="text-muted-foreground text-lg font-medium">Aucun podcast disponible</p>
              <p className="text-sm text-muted-foreground/70 mt-1">Soyez le premier à publier un épisode</p>
            </motion.div>
          ) : (
            <motion.div
              key="podcasts"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="grid grid-cols-1 md:grid-cols-2 gap-6"
            >
              {filtered.map((podcast, i) => (
                <motion.div
                  key={podcast.id}
                  initial={{ opacity: 0, y: 24 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.07, type: "spring", stiffness: 200 }}
                >
                  <Card className="overflow-hidden hover:shadow-xl hover:shadow-purple-500/5 hover:-translate-y-1 transition-all duration-300 group border-border/60">
                    <CardContent className="p-0 flex flex-col sm:flex-row">
                      <div className="relative bg-gradient-to-br from-primary/10 via-purple-100/30 to-primary/5 sm:w-36 flex flex-col items-center justify-center p-6 shrink-0 overflow-hidden">
                        <motion.div
                          whileHover={{ scale: 1.2 }}
                          transition={{ type: "spring", stiffness: 300 }}
                          className="relative z-10"
                        >
                          <PlayCircle className="w-12 h-12 text-primary/60 group-hover:text-primary transition-colors" />
                        </motion.div>
                        <span className="relative z-10 text-xs text-muted-foreground font-semibold mt-2">
                          #{String(i + 1).padStart(2, "0")}
                        </span>
                        <motion.div
                          className="absolute inset-0 bg-gradient-to-br from-primary/20 to-purple-500/10 opacity-0 group-hover:opacity-100 transition-opacity"
                        />
                      </div>
                      <div className="p-5 flex-1 flex flex-col justify-between">
                        <div>
                          <h3 className="font-bold text-lg mb-1 line-clamp-2 group-hover:text-primary transition-colors">
                            {podcast.title}
                          </h3>
                          {podcast.description && (
                            <p className="text-sm text-muted-foreground mb-2 line-clamp-2">{podcast.description}</p>
                          )}
                          <div className="flex items-center gap-3 flex-wrap">
                            <span className="flex items-center gap-1 text-xs text-muted-foreground">
                              <User className="w-3 h-3" />{podcast.author || "InsuranceCore"}
                            </span>
                            {(podcast as any).duration && (
                              <span className="flex items-center gap-1 text-xs text-muted-foreground bg-muted px-2 py-0.5 rounded-full">
                                <Clock className="w-3 h-3" />{(podcast as any).duration}
                              </span>
                            )}
                          </div>
                        </div>
                        <audio
                          controls
                          className="w-full mt-4"
                          style={{ height: "36px" }}
                          src={podcast.audioUrl}
                          preload="none"
                        >
                          Votre navigateur ne supporte pas l'audio.
                        </audio>
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              ))}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
