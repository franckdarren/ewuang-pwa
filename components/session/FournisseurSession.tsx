"use client";

import { useEffect, type ReactNode } from "react";
import { useAuthStore } from "@/stores/authStore";

/** Restaure la session depuis le cookie au démarrage de l'appli. */
export function FournisseurSession({ children }: { children: ReactNode }) {
  const restaurer = useAuthStore((s) => s.restaurer);

  useEffect(() => {
    void restaurer();
  }, [restaurer]);

  return <>{children}</>;
}
