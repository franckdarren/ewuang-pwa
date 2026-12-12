"use client";

import { useEffect, type ReactNode } from "react";
import { resynchroniserPush } from "@/lib/push/client";
import { useAuthStore } from "@/stores/authStore";

/**
 * Restaure la session depuis le cookie au démarrage, puis, une fois connecté,
 * rattache à ce compte l'abonnement push éventuel de l'appareil.
 */
export function FournisseurSession({ children }: { children: ReactNode }) {
  const restaurer = useAuthStore((s) => s.restaurer);
  const etat = useAuthStore((s) => s.etat);
  const utilisateur = useAuthStore((s) => s.profil?.id ?? null);

  useEffect(() => {
    void restaurer();
  }, [restaurer]);

  useEffect(() => {
    if (etat === "connecte" && utilisateur) void resynchroniserPush();
  }, [etat, utilisateur]);

  return <>{children}</>;
}
