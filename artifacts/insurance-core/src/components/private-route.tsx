import { ReactNode } from "react";
import { useLocation } from "wouter";
import { useAuth } from "@/hooks/use-auth";

// Redirige vers /connexion si non connecté
export function PrivateRoute({ children }: { children: ReactNode }) {
  const { isAuthenticated } = useAuth();
  const [, setLocation] = useLocation();

  if (!isAuthenticated) {
    setLocation("/connexion");
    return null;
  }
  return <>{children}</>;
}

// Redirige vers /tableau-de-bord si le rôle ne correspond pas
export function RoleRoute({
  children,
  allowedRoles,
}: {
  children: ReactNode;
  allowedRoles: string[];
}) {
  const { isAuthenticated, user } = useAuth();
  const [, setLocation] = useLocation();

  if (!isAuthenticated) {
    setLocation("/connexion");
    return null;
  }

  const role = user?.role || user?.profileType || "client";
  if (!allowedRoles.includes(role)) {
    setLocation("/tableau-de-bord");
    return null;
  }

  return <>{children}</>;
}

// Redirige vers /tableau-de-bord si déjà connecté (pour login/inscription)
export function GuestRoute({ children }: { children: ReactNode }) {
  const { isAuthenticated } = useAuth();
  const [, setLocation] = useLocation();

  if (isAuthenticated) {
    setLocation("/tableau-de-bord");
    return null;
  }
  return <>{children}</>;
}
