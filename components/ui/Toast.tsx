"use client";

import { useEffect, useState } from "react";

/**
 * Équivalent de la SnackBar flottante d'ewg (`_snack` de productCardUnified) :
 * une ligne, fond inverseSurface (bleu primaire), 1,6 s, la suivante remplace
 * la précédente (`hideCurrentSnackBar`). Un seul `<ZoneToast />` dans le layout
 * racine ; n'importe quel composant appelle `afficherToast(message)`.
 */

const DUREE_MS = 1600;
const EVENEMENT = "ewg-toast";

export function afficherToast(message: string): void {
  window.dispatchEvent(new CustomEvent<string>(EVENEMENT, { detail: message }));
}

export function ZoneToast() {
  const [toast, setToast] = useState<{ id: number; message: string } | null>(null);

  useEffect(() => {
    let minuteur: ReturnType<typeof setTimeout> | undefined;
    const ecouter = (e: Event) => {
      const message = (e as CustomEvent<string>).detail;
      clearTimeout(minuteur);
      setToast({ id: Date.now(), message });
      minuteur = setTimeout(() => setToast(null), DUREE_MS);
    };
    window.addEventListener(EVENEMENT, ecouter);
    return () => {
      window.removeEventListener(EVENEMENT, ecouter);
      clearTimeout(minuteur);
    };
  }, []);

  return (
    <div
      role="status"
      aria-live="polite"
      className="pointer-events-none fixed inset-x-0 z-70 flex justify-center px-4"
      // Au-dessus de la barre d'onglets (~85 px) et de la zone sûre.
      style={{ bottom: "calc(env(safe-area-inset-bottom) + 96px)" }}
    >
      {toast && (
        <p key={toast.id} className="fondu-phase max-w-md rounded-md bg-primaire px-4 py-3.5 text-sm text-white shadow-lg">
          {toast.message}
        </p>
      )}
    </div>
  );
}
