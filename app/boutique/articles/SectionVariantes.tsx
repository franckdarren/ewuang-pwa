"use client";

import type { VarianteSaisie } from "@/lib/boutique/articles";
import { ChampPhoto } from "./ChampPhoto";

export type VarianteForm = VarianteSaisie & { cle: string; image: string | null };

type Props = {
  variantes: VarianteForm[];
  onChange: (v: VarianteForm[]) => void;
  onSupprimer: (v: VarianteForm) => void;
};

let compteur = 0;
export function nouvelleVariante(): VarianteForm {
  compteur += 1;
  return { cle: `n${compteur}`, taille: "", couleur: "", stock: 1, photo: null, image: null };
}

/** Tailles / couleurs, chacune avec son stock et sa photo. Le stock de l'article devient leur somme. */
export function SectionVariantes({ variantes, onChange, onSupprimer }: Props) {
  function maj(cle: string, champ: Partial<VarianteForm>) {
    onChange(variantes.map((v) => (v.cle === cle ? { ...v, ...champ } : v)));
  }

  return (
    <fieldset className="space-y-3">
      <legend className="mb-1 font-semibold text-primaire">Variantes (taille, couleur)</legend>
      {variantes.length === 0 && (
        <p className="text-sm text-texte-secondaire">Aucune variante : l&apos;article est vendu tel quel, avec un stock unique.</p>
      )}
      {variantes.map((v, i) => (
        <div key={v.cle} className="space-y-2 rounded-xl bg-surface p-3">
          <div className="flex items-center justify-between">
            <p className="text-sm font-semibold">Variante {i + 1}</p>
            <button type="button" onClick={() => onSupprimer(v)} className="text-sm font-semibold text-erreur">
              Retirer
            </button>
          </div>
          <div className="grid grid-cols-3 gap-2">
            <Petit libelle="Taille" valeur={v.taille} onChange={(x) => maj(v.cle, { taille: x })} />
            <Petit libelle="Couleur" valeur={v.couleur} onChange={(x) => maj(v.cle, { couleur: x })} />
            <Petit
              libelle="Stock"
              valeur={String(v.stock)}
              numerique
              onChange={(x) => maj(v.cle, { stock: Math.max(0, Math.min(100000, Math.floor(Number(x) || 0))) })}
            />
          </div>
          <ChampPhoto libelle="Photo de la variante" actuelle={v.image} fichier={v.photo} onChange={(f) => maj(v.cle, { photo: f })} compact />
        </div>
      ))}
      <button
        type="button"
        onClick={() => onChange([...variantes, nouvelleVariante()])}
        className="h-11 w-full rounded-xl border border-dashed border-primaire font-semibold text-primaire"
      >
        + Ajouter une variante
      </button>
    </fieldset>
  );
}

function Petit({ libelle, valeur, onChange, numerique = false }: { libelle: string; valeur: string; onChange: (v: string) => void; numerique?: boolean }) {
  return (
    <label className="block text-xs font-medium text-texte-secondaire">
      {libelle}
      <input
        value={valeur}
        inputMode={numerique ? "numeric" : undefined}
        type={numerique ? "number" : "text"}
        min={numerique ? 0 : undefined}
        maxLength={numerique ? undefined : 255}
        onChange={(e) => onChange(e.target.value)}
        className="mt-1 h-11 w-full rounded-lg border border-bordure bg-white px-2 text-base text-texte focus:outline-none focus:ring-2 focus:ring-primaire/40"
      />
    </label>
  );
}
