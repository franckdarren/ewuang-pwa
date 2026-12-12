"use client";

import { useEffect, useId, useMemo } from "react";

type Props = {
  libelle: string;
  /** Photo déjà en ligne (modification). */
  actuelle: string | null;
  fichier: File | null;
  onChange: (f: File | null) => void;
  compact?: boolean;
};

/**
 * Choix d'une photo avec aperçu local. `capture` n'est pas imposé : sur
 * téléphone, le système propose lui-même appareil photo ou galerie.
 */
export function ChampPhoto({ libelle, actuelle, fichier, onChange, compact = false }: Props) {
  const id = useId();
  // Aperçu dérivé du fichier ; l'effet ne sert qu'à libérer la mémoire.
  const apercu = useMemo(() => (fichier ? URL.createObjectURL(fichier) : null), [fichier]);
  useEffect(() => {
    return () => {
      if (apercu) URL.revokeObjectURL(apercu);
    };
  }, [apercu]);

  const affichee = fichier ? apercu : actuelle;
  const taille = compact ? "h-16 w-16" : "h-32 w-32";

  return (
    <div className="flex items-center gap-3">
      <label
        htmlFor={id}
        className={`relative flex ${taille} shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded-xl bg-surface ring-1 ring-bordure hover:ring-primaire has-focus-visible:outline-2 has-focus-visible:outline-primaire`}
      >
        {affichee ? (
          // Aperçu local (blob:) ou URL déjà publiée : hors optimiseur.
          // eslint-disable-next-line @next/next/no-img-element
          <img src={affichee} alt="" className="h-full w-full object-cover" />
        ) : (
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" className="text-texte-secondaire" aria-hidden>
            <rect x="3" y="6" width="18" height="14" rx="2" />
            <circle cx="12" cy="13" r="3.5" />
            <path d="M8 6l1.5-2h5L16 6" />
          </svg>
        )}
        <input
          id={id}
          type="file"
          accept="image/*"
          className="sr-only"
          onChange={(e) => onChange(e.target.files?.[0] ?? null)}
        />
      </label>
      <div className="text-sm">
        <p className="font-medium">{libelle}</p>
        <p className="text-xs text-texte-secondaire">{affichee ? "Touchez l'image pour la changer" : "Touchez pour ajouter"}</p>
        {fichier && (
          <button type="button" onClick={() => onChange(null)} className="mt-1 text-xs font-semibold text-erreur">
            Annuler ce choix
          </button>
        )}
      </div>
    </div>
  );
}
