import { useState, useEffect, useRef } from "react";
import { Link } from "wouter";
import { motion, AnimatePresence } from "framer-motion";
import { useAuth } from "@/hooks/use-auth";
import { useToast } from "@/hooks/use-toast";
import { apiGet, apiPost } from "@/hooks/use-api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Send, MessageCircle, Hash, User } from "lucide-react";

interface Room { id: number; name: string; description?: string; }
interface Message { id: number; content: string; authorName: string; authorProfileType: string; createdAt: string; }

const PROFILE_COLORS: Record<string, string> = {
  admin: "bg-red-100 text-red-700",
  bloggueur: "bg-purple-100 text-purple-700",
  journaliste: "bg-orange-100 text-orange-700",
  client: "bg-blue-100 text-blue-700",
  ecole: "bg-teal-100 text-teal-700",
  compagnie: "bg-green-100 text-green-700",
  participant: "bg-gray-100 text-gray-700",
};

export default function Chat() {
  const { isAuthenticated, user } = useAuth();
  const { toast } = useToast();
  const [rooms, setRooms] = useState<Room[]>([]);
  const [activeRoom, setActiveRoom] = useState<Room | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    apiGet<Room[]>("/chat/rooms").then((data) => {
      setRooms(data);
      if (data.length > 0) setActiveRoom(data[0]);
    }).catch(() => {
      setRooms([
        { id: 1, name: "Général", description: "Discussion générale sur l'assurance" },
        { id: 2, name: "Courtiers", description: "Espace dédié aux courtiers" },
        { id: 3, name: "Entreprises", description: "Questions des compagnies" },
      ]);
    });
  }, []);

  useEffect(() => {
    if (!activeRoom || !isAuthenticated) return;
    loadMessages();
    pollRef.current = setInterval(loadMessages, 5000);
    return () => { if (pollRef.current) clearInterval(pollRef.current); };
  }, [activeRoom, isAuthenticated]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  async function loadMessages() {
    if (!activeRoom) return;
    try {
      const data = await apiGet<Message[]>(`/chat/rooms/${activeRoom.id}/messages?limit=50`);
      setMessages(data);
    } catch {}
  }

  async function sendMessage(e: React.FormEvent) {
    e.preventDefault();
    if (!message.trim() || !activeRoom) return;
    setSending(true);
    try {
      const msg = await apiPost<Message>(`/chat/rooms/${activeRoom.id}/messages`, { content: message.trim() });
      setMessages((prev) => [...prev, msg]);
      setMessage("");
    } catch (err: any) {
      toast({ variant: "destructive", title: "Erreur", description: err.message });
    } finally { setSending(false); }
  }

  if (!isAuthenticated) {
    return (
      <div className="container mx-auto px-4 py-20 text-center">
        <MessageCircle className="w-16 h-16 text-primary mx-auto mb-6" />
        <h1 className="text-3xl font-bold mb-4">Chat en direct</h1>
        <p className="text-muted-foreground mb-6 max-w-md mx-auto">
          Rejoignez les discussions en temps réel avec la communauté des professionnels de l'assurance au Cameroun.
        </p>
        <Link href="/connexion"><Button size="lg">Se connecter pour participer</Button></Link>
        <p className="mt-4 text-sm text-muted-foreground">
          Pas encore de compte ? <Link href="/inscription" className="text-primary hover:underline">S'inscrire gratuitement</Link>
        </p>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-6">
      <h1 className="text-3xl font-bold mb-6">Chat en direct</h1>
      <div className="flex h-[70vh] gap-4">
        {/* Sidebar rooms */}
        <div className="w-56 shrink-0 bg-card border border-border rounded-2xl overflow-hidden flex flex-col">
          <div className="p-3 border-b border-border bg-muted/30">
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Salons</p>
          </div>
          <div className="flex-1 overflow-y-auto p-2">
            {rooms.map((room) => (
              <button key={room.id} onClick={() => setActiveRoom(room)}
                className={`w-full text-left px-3 py-2.5 rounded-xl text-sm flex items-center gap-2 transition-colors mb-1 ${activeRoom?.id === room.id ? "bg-primary/10 text-primary font-medium" : "hover:bg-muted text-foreground/70"}`}>
                <Hash className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">{room.name}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Chat area */}
        <div className="flex-1 bg-card border border-border rounded-2xl flex flex-col overflow-hidden">
          {activeRoom ? (
            <>
              <div className="p-4 border-b border-border bg-muted/20 flex items-center gap-2">
                <Hash className="w-4 h-4 text-primary" />
                <span className="font-bold">{activeRoom.name}</span>
                {activeRoom.description && <span className="text-xs text-muted-foreground">— {activeRoom.description}</span>}
              </div>

              <div className="flex-1 overflow-y-auto p-4 space-y-3">
                {messages.length === 0 && (
                  <div className="text-center text-muted-foreground py-8 text-sm">
                    Aucun message pour l'instant. Soyez le premier à écrire !
                  </div>
                )}
                <AnimatePresence>
                  {messages.map((msg) => {
                    const isMe = msg.authorName === user?.name;
                    return (
                      <motion.div key={msg.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
                        className={`flex flex-col ${isMe ? "items-end" : "items-start"}`}>
                        <div className="flex items-center gap-2 mb-1">
                          {!isMe && (
                            <>
                              <span className="text-xs font-medium text-foreground/80">{msg.authorName}</span>
                              <span className={`text-xs px-1.5 py-0.5 rounded-full font-medium ${PROFILE_COLORS[msg.authorProfileType] || "bg-gray-100 text-gray-700"}`}>
                                {msg.authorProfileType}
                              </span>
                            </>
                          )}
                          <span className="text-xs text-muted-foreground">
                            {new Date(msg.createdAt).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })}
                          </span>
                        </div>
                        <div className={`max-w-xs lg:max-w-md px-4 py-2.5 rounded-2xl text-sm ${isMe ? "bg-primary text-white rounded-br-md" : "bg-muted rounded-bl-md"}`}>
                          {msg.content}
                        </div>
                      </motion.div>
                    );
                  })}
                </AnimatePresence>
                <div ref={messagesEndRef} />
              </div>

              <form onSubmit={sendMessage} className="p-3 border-t border-border flex gap-2">
                <Input
                  placeholder={`Message dans #${activeRoom.name}...`}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  className="flex-1"
                />
                <Button type="submit" disabled={sending || !message.trim()} size="icon">
                  <Send className="w-4 h-4" />
                </Button>
              </form>
            </>
          ) : (
            <div className="flex-1 flex items-center justify-center text-muted-foreground">
              Sélectionnez un salon
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
