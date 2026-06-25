import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/hooks/use-auth";
import { useToast } from "@/hooks/use-toast";
import { apiGet, apiPost } from "@/hooks/use-api";
import { MessageSquare, Send, Users, X, ChevronLeft } from "lucide-react";

interface Message {
  id: number;
  fromUserId: number;
  fromUserName: string;
  toUserId: number;
  toUserName: string;
  content: string;
  isRead: boolean;
  createdAt: string;
}

interface Conversation {
  userId: number;
  userName: string;
  lastMessage: string;
  lastDate: string;
  unread: number;
}

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  // Si on veut ouvrir directement une conversation
  initialUserId?: number;
  initialUserName?: string;
}

export function MessagingPanel({ open, onOpenChange, initialUserId, initialUserName }: Props) {
  const { user } = useAuth();
  const { toast } = useToast();
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeUserId, setActiveUserId] = useState<number | null>(initialUserId || null);
  const [activeUserName, setActiveUserName] = useState<string | null>(initialUserName || null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState("");
  const [sending, setSending] = useState(false);
  const [view, setView] = useState<"list" | "chat">(initialUserId ? "chat" : "list");
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (!open) return;
    loadConversations();
    if (initialUserId) {
      setActiveUserId(initialUserId);
      setActiveUserName(initialUserName || "");
      setView("chat");
    }
  }, [open]);

  useEffect(() => {
    if (activeUserId && open) {
      loadMessages(activeUserId);
      // Polling toutes les 3 secondes
      pollRef.current = setInterval(() => loadMessages(activeUserId), 3000);
    }
    return () => {
      if (pollRef.current) clearInterval(pollRef.current);
    };
  }, [activeUserId, open]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  async function loadConversations() {
    try {
      const data = await apiGet<Conversation[]>("/messaging/conversations");
      setConversations(data);
    } catch {}
  }

  async function loadMessages(userId: number) {
    try {
      const data = await apiGet<Message[]>(`/messaging/${userId}`);
      setMessages(data);
    } catch {}
  }

  async function sendMessage() {
    if (!newMessage.trim() || !activeUserId) return;
    setSending(true);
    try {
      await apiPost("/messaging", { toUserId: activeUserId, content: newMessage.trim() });
      setNewMessage("");
      await loadMessages(activeUserId);
      loadConversations();
    } catch (e: any) {
      toast({ variant: "destructive", title: "Erreur", description: e.message });
    } finally {
      setSending(false);
    }
  }

  if (!open) return null;

  return (
    <div className="fixed bottom-4 right-4 w-80 md:w-96 bg-card border border-border rounded-2xl shadow-2xl shadow-primary/10 z-50 flex flex-col overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-border bg-gradient-to-r from-primary/10 to-blue-50/20">
        <div className="flex items-center gap-2">
          {view === "chat" && (
            <button onClick={() => { setView("list"); setActiveUserId(null); }}
              className="p-1 rounded-lg hover:bg-muted transition-colors mr-1">
              <ChevronLeft className="w-4 h-4" />
            </button>
          )}
          <MessageSquare className="w-4 h-4 text-primary" />
          <span className="font-semibold text-sm">
            {view === "chat" ? activeUserName : "Messagerie"}
          </span>
        </div>
        <button onClick={() => onOpenChange(false)} className="p-1 rounded-lg hover:bg-muted transition-colors">
          <X className="w-4 h-4" />
        </button>
      </div>

      <AnimatePresence mode="wait">
        {view === "list" ? (
          <motion.div key="list" initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }} className="flex-1 overflow-y-auto max-h-80">
            {conversations.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground text-sm">
                <Users className="w-8 h-8 mx-auto mb-2 opacity-30" />
                Aucune conversation
              </div>
            ) : conversations.map(conv => (
              <button key={conv.userId}
                onClick={() => { setActiveUserId(conv.userId); setActiveUserName(conv.userName); setView("chat"); }}
                className="w-full text-left px-4 py-3 hover:bg-muted/40 border-b border-border/50 transition-colors">
                <div className="flex items-center justify-between mb-0.5">
                  <span className="font-medium text-sm">{conv.userName}</span>
                  {conv.unread > 0 && (
                    <span className="bg-primary text-white text-xs rounded-full min-w-[18px] h-[18px] flex items-center justify-center px-1">
                      {conv.unread}
                    </span>
                  )}
                </div>
                <p className="text-xs text-muted-foreground truncate">{conv.lastMessage}</p>
              </button>
            ))}
          </motion.div>
        ) : (
          <motion.div key="chat" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 20 }} className="flex flex-col flex-1">
            <div className="flex-1 overflow-y-auto max-h-64 px-3 py-2 space-y-2">
              {messages.length === 0 ? (
                <p className="text-center text-muted-foreground text-xs py-4">Démarrez la conversation</p>
              ) : messages.map(msg => {
                const isMe = msg.fromUserId === user?.id;
                return (
                  <div key={msg.id} className={`flex ${isMe ? "justify-end" : "justify-start"}`}>
                    <div className={`max-w-[75%] px-3 py-2 rounded-2xl text-sm ${
                      isMe ? "bg-primary text-white rounded-br-sm" : "bg-muted rounded-bl-sm"
                    }`}>
                      <p>{msg.content}</p>
                      <p className={`text-[10px] mt-0.5 ${isMe ? "text-primary-foreground/70" : "text-muted-foreground"}`}>
                        {new Date(msg.createdAt).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })}
                      </p>
                    </div>
                  </div>
                );
              })}
              <div ref={messagesEndRef} />
            </div>
            {/* Input */}
            <div className="border-t border-border px-3 py-2 flex gap-2">
              <Input
                className="h-8 text-sm"
                placeholder="Votre message..."
                value={newMessage}
                onChange={e => setNewMessage(e.target.value)}
                onKeyDown={e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); sendMessage(); } }}
              />
              <Button size="sm" className="h-8 w-8 p-0 shrink-0" onClick={sendMessage} disabled={sending || !newMessage.trim()}>
                <Send className="w-3.5 h-3.5" />
              </Button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
