import { useEffect } from "react";
import { useLocation } from "wouter";
import { useAuth } from "@/hooks/use-auth";
import { useGetMe } from "@workspace/api-client-react";
import { motion } from "framer-motion";
import AdminDashboard from "./dashboard/admin";
import BloggueurDashboard from "./dashboard/bloggueur";
import JournalisteDashboard from "./dashboard/journaliste";
import ClientDashboard from "./dashboard/client";
import EcoleDashboard from "./dashboard/ecole";
import CompagnieDashboard from "./dashboard/compagnie";

export default function Dashboard() {
  const [, setLocation] = useLocation();
  const { isAuthenticated, user, login, profileType } = useAuth();

  useEffect(() => {
    if (!isAuthenticated) setLocation("/connexion");
  }, [isAuthenticated, setLocation]);

  const { data: freshUser } = useGetMe({
    query: {
      enabled: isAuthenticated,
      retry: false,
      onSuccess: (data: any) => {
        if (data && user) {
          login(localStorage.getItem("insurancecore_token") || "", data);
        }
      },
    },
  } as any);

  if (!isAuthenticated) return null;

  if (!user) {
    return (
      <div className="container mx-auto px-4 py-20 text-center text-muted-foreground">
        Chargement de votre espace...
      </div>
    );
  }

  function getDashboard() {
    const role = user?.role || user?.profileType || "client";
    if (role === "admin") return <AdminDashboard />;
    if (role === "bloggueur") return <BloggueurDashboard />;
    if (role === "journaliste") return <JournalisteDashboard />;
    if (role === "ecole") return <EcoleDashboard />;
    if (role === "compagnie") return <CompagnieDashboard />;
    return <ClientDashboard />;
  }

  return (
    <div className="container mx-auto px-4 py-10 max-w-6xl">
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
        {getDashboard()}
      </motion.div>
    </div>
  );
}
