"use client";

import { useEffect, useMemo, useState } from "react";
import { Icone } from "@/components/ui/Icone";
import { afficherToast } from "@/components/ui/Toast";
import type { VarianteSaisie } from "@/lib/boutique/articles";
import { ChampPhoto } from "./ChampPhoto";
import { ChampSaisie, Section } from "./ElementsFormulaire";

export type VarianteForm = VarianteSaisie & { cle: string; image: string | null };

/** Même plafond que les routes de stock. */
const STOCK_MAX = 100000;

let compteur = 0;
function cleUnique(): string {
  compteur += 1;
  return `n${compteur}`;
}

type Props = {
  variantes: VarianteForm[];
  onChange: (v: VarianteForm[]) => void;
  onSupprimer: (v: VarianteForm) => void;
};

/**
 * Les deux sections de variations d'ewg : « Variations ajoutées » (une carte
 * par variante, photo 60 px, couleur, taille, stock, corbeille) puis
 * « Ajouter une variation » (taille facultative, couleur, stock, photo, bouton
 * « Ajouter variation »). Le stock de l'article devient leur somme.
 */
export function SectionVariantes({ variantes, onChange, onSupprimer }: Props) {
  const [taille, setTaille] = useState("");
  const [couleur, setCouleur] = useState("");
  const [stock, setStock] = useState("");
  const [photo, setPhoto] = useState<File | null>(null);

  function ajouter() {
    const n = Number(stock);
    if (!couleur.trim() || stock === "" || !Number.isInteger(n) || n < 0 || n > STOCK_MAX) {
      afficherToast("Veuillez remplir tous les champs de variation");
      return;
    }
    onChange([...variantes, { cle: cleUnique(), taille: taille.trim(), couleur: couleur.trim(), stock: n, photo, image: null }]);
    setTaille("");
    setCouleur("");
    setStock("");
    setPhoto(null);
  }

  return (
    <>
      <Section titre="Variations ajoutées" icone="list_alt">
        {variantes.length === 0 ? (
          <p className="flex items-center gap-3 rounded-xl bg-secondaire/5 p-5 text-ewg-base text-texte-secondaire">
            <Icone nom="info_outline_rounded" taille={24} />
            Aucune variation ajoutée
          </p>
        ) : (
          <ul className="space-y-3">
            {variantes.map((v) => (
              <CarteVariante key={v.cle} variante={v} onSupprimer={() => onSupprimer(v)} />
            ))}
          </ul>
        )}
      </Section>

      <Section titre="Ajouter une variation" icone="palette">
        <ChampSaisie id="var-taille" libelle="Taille ou pointure (facultatif)" valeur={taille} onChange={setTaille} maxLength={255} />
        <ChampSaisie id="var-couleur" libelle="Couleur" obligatoire valeur={couleur} onChange={setCouleur} maxLength={255} />
        <ChampSaisie id="var-stock" libelle="Stock" obligatoire numerique valeur={stock} onChange={setStock} />
        <div className="mt-3">
          <ChampPhoto libelle="Photo de la variation (facultatif)" actuelle={null} fichier={photo} onChange={setPhoto} hauteur={110} />
        </div>
        <button
          type="button"
          onClick={ajouter}
          className="mt-4 flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-secondaire-fonce text-ewg-base font-semibold text-white active:scale-[0.98]"
        >
          <Icone nom="add" taille={20} />
          Ajouter variation
        </button>
      </Section>
    </>
  );
}

function CarteVariante({ variante: v, onSupprimer }: { variante: VarianteForm; onSupprimer: () => void }) {
  const apercu = useMemo(() => (v.photo ? URL.createObjectURL(v.photo) : null), [v.photo]);
  useEffect(() => {
    return () => {
      if (apercu) URL.revokeObjectURL(apercu);
    };
  }, [apercu]);
  const image = apercu ?? v.image;

  return (
    <li className="flex items-center gap-3 rounded-xl border border-secondaire/30 bg-white p-4">
      <span className="flex h-15 w-15 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-secondaire/10 text-primaire">
        {/* Aperçu local (blob:) ou URL déjà publiée : hors optimiseur. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {image ? <img src={image} alt="" className="h-full w-full object-cover" /> : <Icone nom="image" taille={24} />}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-ewg-lg font-semibold text-primaire">{v.couleur || "Sans couleur"}</span>
        {v.taille && <span className="mt-0.5 block text-ewg-md text-texte-secondaire">Taille : {v.taille}</span>}
        <span className="mt-0.5 block text-ewg-md text-texte-secondaire">Stock : {v.stock}</span>
      </span>
      <button type="button" onClick={onSupprimer} aria-label={`Supprimer la variation ${v.couleur}`} className="flex h-11 w-11 items-center justify-center rounded-full text-erreur hover:bg-erreur/5">
        <Icone nom="delete_outline" taille={22} />
      </button>
    </li>
  );
}
