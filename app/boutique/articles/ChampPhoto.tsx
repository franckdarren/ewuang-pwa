"use client";

import { useEffect, useId, useMemo } from "react";
import { Icone } from "@/components/ui/Icone";

type Props = {
  /** Texte affiché tant qu'aucune image n'est choisie. */
  libelle: string;
  /** Photo déjà en ligne (modification). */
  actuelle: string | null;
  fichier: File | null;
  onChange: (f: File | null) => void;
  /** Hauteur de la zone, en px (150 pour l'image principale dans ewg). */
  hauteur?: number;
};

/**
 * `_buildImagePicker` d'ewg : zone turquoise pâle arrondie 12, bord épais,
 * rond « ajouter une photo » et consigne ; l'aperçu la remplit une fois
 * l'image choisie. `capture` n'est pas imposé : sur téléphone, le système
 * propose lui-même appareil photo ou galerie.
 */
export function ChampPhoto({ libelle, actuelle, fichier, onChange, hauteur = 150 }: Props) {
  const id = useId();
  // Aperçu dérivé du fichier ; l'effet ne sert qu'à libérer la mémoire.
  const apercu = useMemo(() => (fichier ? URL.createObjectURL(fichier) : null), [fichier]);
  useEffect(() => {
    return () => {
      if (apercu) URL.revokeObjectURL(apercu);
    };
  }, [apercu]);

  const affichee = fichier ? apercu : actuelle;

  return (
    <div>
      <label
        htmlFor={id}
        className="relative flex w-full cursor-pointer flex-col items-center justify-center overflow-hidden rounded-xl border-2 border-secondaire/30 bg-secondaire/5 has-focus-visible:outline-2 has-focus-visible:outline-primaire"
        style={{ height: hauteur }}
      >
        {affichee ? (
          // Aperçu local (blob:) ou URL déjà publiée : hors optimiseur.
          // eslint-disable-next-line @next/next/no-img-element
          <img src={affichee} alt="" className="h-full w-full rounded-[10px] object-cover" />
        ) : (
          <>
            <span className="rounded-full bg-primaire/10 p-4 text-primaire">
              <Icone nom="add_a_photo_outlined" taille={hauteur < 130 ? 24 : 32} />
            </span>
            <span className="mt-3 line-clamp-2 px-4 text-center text-ewg-base text-texte-secondaire">{libelle}</span>
          </>
        )}
        <input id={id} type="file" accept="image/*" className="sr-only" onChange={(e) => onChange(e.target.files?.[0] ?? null)} />
      </label>
      {fichier && (
        <button type="button" onClick={() => onChange(null)} className="mt-1.5 min-h-9 text-ewg-sm font-semibold text-erreur">
          Annuler ce choix
        </button>
      )}
    </div>
  );
}
