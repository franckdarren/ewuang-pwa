import Link from "next/link";
import type { ReactNode } from "react";
import { Icone, type NomIcone } from "@/components/ui/Icone";
import { normaliser } from "@/lib/statuts";

/** `SectionTitle` d'ewg : titre de section (18, gras, primaire) et « Voir tout » turquoise foncé. */
export function TitreSection({ children, voirTout }: { children: ReactNode; voirTout?: string }) {
  return (
    <div className="flex items-center justify-between gap-2">
      <h2 className="titre-section truncate text-primaire">{children}</h2>
      {voirTout && (
        <Link href={voirTout} className="flex min-h-12 items-center px-3 text-ewg-base font-semibold text-secondaire-fonce">
          Voir tout
        </Link>
      )}
    </div>
  );
}

/** `_SectionHeader` de l'onglet Boutique d'ewg : pastille d'icône turquoise + titre 16 gras. */
export function EnTeteSection({ icone, children }: { icone: NomIcone; children: ReactNode }) {
  return (
    <div className="mb-3 mt-1 flex items-center gap-2.5">
      <span className="rounded-lg bg-secondaire/10 p-2 text-secondaire">
        <Icone nom={icone} taille={16} />
      </span>
      <h2 className="truncate text-ewg-lg font-bold text-primaire">{children}</h2>
    </div>
  );
}

/**
 * `FiltreChip` d'ewg : pilule arrondie 20, 44 px de haut minimum ; active =
 * aplat primaire, texte blanc ; inactive = blanc, bord primaire à 15 %.
 * Transition de 200 ms comme l'`AnimatedContainer`.
 */
export function PuceFiltre({ libelle, icone, actif, href }: { libelle: string; icone?: NomIcone; actif: boolean; href: string }) {
  return (
    <Link
      href={href}
      aria-current={actif ? "page" : undefined}
      className={`flex min-h-11 shrink-0 items-center gap-1.5 rounded-[20px] border px-3.5 py-2 text-ewg-sm font-semibold transition-colors duration-200 ${
        actif ? "border-primaire bg-primaire text-white" : "border-primaire/15 bg-white text-primaire"
      }`}
    >
      {icone && <Icone nom={icone} taille={16} />}
      {libelle}
    </Link>
  );
}

/** `BarreFiltres` : rangée de puces défilante, 8 px d'écart, jusqu'au bord de l'écran. */
export function BarreFiltres({ children }: { children: ReactNode }) {
  return <nav className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-2 pt-3 scrollbar-none">{children}</nav>;
}

const ICONES_CATEGORIE: Record<string, NomIcone> = {
  homme: "man_rounded",
  femme: "woman_rounded",
  electronique: "devices_rounded",
  electromenager: "kitchen_rounded",
  cosmetique: "face_retouching_natural_rounded",
  cosmetiques: "face_retouching_natural_rounded",
  maison: "home_rounded",
  mode: "checkroom_rounded",
  vetement: "checkroom_rounded",
  vetements: "checkroom_rounded",
  sport: "sports_soccer_rounded",
  jouet: "toys_rounded",
  jouets: "toys_rounded",
  alimentation: "restaurant_rounded",
  nourriture: "restaurant_rounded",
  sante: "local_pharmacy_rounded",
  pharmacie: "local_pharmacy_rounded",
};

/** Même table que `_getCategoryIcon` d'ewg (correspondance exacte du nom normalisé). */
export function iconeCategorie(nom: string): NomIcone {
  return ICONES_CATEGORIE[normaliser(nom)] ?? "category_rounded";
}
