"use client";

import { useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { OverlayChargement } from "@/components/ui/OverlayChargement";
import { useAuthStore } from "@/stores/authStore";

/**
 * Écran réservé aux utilisateurs connectés. Attend la restauration de la
 * session, puis renvoie vers la connexion avec retour ici. L'API reste seule
 * garante de l'accès : ceci n'évite qu'un écran vide.
 */
export function PageProtegee({ suite, children }: { suite: string; children: ReactNode }) {
  const router = useRouter();
  const etat = useAuthStore((s) => s.etat);

  useEffect(() => {
    if (etat === "deconnecte") router.replace(`/login?suite=${encodeURIComponent(suite)}`);
  }, [etat, router, suite]);

  if (etat !== "connecte") return <OverlayChargement message="Chargement…" />;
  return <>{children}</>;
}
