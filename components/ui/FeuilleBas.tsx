"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { Icone } from "@/components/ui/Icone";

type Props = { ouverte: boolean; onFermer: () => void; titre: string; children: ReactNode };

/**
 * Feuille du bas d'une fiche détail d'ewg (`showModalBottomSheet` +
 * `DraggableScrollableSheet` à 78 %) : blanche, arrondie 24 en haut, poignée
 * 40 × 4, titre 18/700 et croix de fermeture, contenu défilant. Toucher le
 * voile ou Échap ferme, comme un modal Flutter.
 */
export function FeuilleBas({ ouverte, onFermer, titre, children }: Props) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (ouverte && !d.open) d.showModal();
    if (!ouverte && d.open) d.close();
  }, [ouverte]);

  return (
    <dialog
      ref={ref}
      aria-label={titre}
      onCancel={(e) => {
        e.preventDefault();
        onFermer();
      }}
      onClick={(e) => {
        if (e.target === ref.current) onFermer();
      }}
      className="feuille-bas m-0 mt-auto max-h-[78dvh] w-full max-w-none overflow-y-auto overscroll-contain rounded-t-3xl bg-white p-0 backdrop:bg-black/50"
    >
      <div className="px-6 pt-3" style={{ paddingBottom: "calc(env(safe-area-inset-bottom) + 32px)" }}>
        <div className="mx-auto mb-6 h-1 w-10 rounded-lg bg-gray-300" />
        <div className="flex items-center gap-2">
          <h2 className="min-w-0 flex-1 truncate text-ewg-xl font-bold text-primaire">{titre}</h2>
          <button
            type="button"
            onClick={onFermer}
            aria-label="Fermer"
            className="-mr-3 flex h-12 w-12 items-center justify-center rounded-full text-texte-secondaire hover:bg-primaire/5"
          >
            <Icone nom="close_rounded" taille={22} />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}
