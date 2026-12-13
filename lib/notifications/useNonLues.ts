"use client";

import { useEffect, useState } from "react";
import { apiFetch } from "@/lib/apiFetch";
import { lireNombre, lireObjet } from "@/lib/catalogue/types";

/** Compteur de notifications non lues (`/notifications/count`), relu au retour sur l'appli. */
export function useNonLues(actif: boolean): number {
  const [n, setN] = useState(0);
  useEffect(() => {
    if (!actif) return;
    const lire = () =>
      apiFetch("/notifications/count", { cache: "no-store" })
        .then(async (r) => (r.ok ? setN(lireNombre(lireObjet(await r.json()).unread_count)) : undefined))
        .catch(() => undefined);
    void lire();
    const auRetour = () => document.visibilityState === "visible" && void lire();
    document.addEventListener("visibilitychange", auRetour);
    return () => document.removeEventListener("visibilitychange", auRetour);
  }, [actif]);
  return actif ? n : 0;
}
