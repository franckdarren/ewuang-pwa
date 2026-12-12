"use client";

import { useEffect } from "react";

/**
 * Enregistre `public/sw.js`. Hors production, aucun service worker : un cache
 * de dev masquerait les modifications.
 */
export function EnregistrementSW() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production") return;
    if (!("serviceWorker" in navigator)) return;
    navigator.serviceWorker
      .register("/sw.js", { scope: "/", updateViaCache: "none" })
      .catch((err: unknown) => console.error("[sw] enregistrement impossible", err));
  }, []);

  return null;
}
