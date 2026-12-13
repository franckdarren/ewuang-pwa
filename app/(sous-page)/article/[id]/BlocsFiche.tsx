"use client";

import { useState } from "react";
import { LienAvant } from "@/components/animations/Glissement";
import { Icone } from "@/components/ui/Icone";
import type { Article } from "@/lib/catalogue/types";
import { formatNombre } from "@/lib/format";
import { quantiteAuPanier } from "@/lib/panier/ajouter";
import { useEstHydrate } from "@/lib/useEstHydrate";
import { usePanierStore } from "@/stores/panierStore";

/** `_buildPriceSection` : encart dégradé très léger, arrondi 16 ; promo = prix barré, prix rouge, pastille « -x% ». */
export function BlocPrix({ article: a }: { article: Article }) {
  const promo = a.is_promotion && a.prix_promotion > 0 && a.prix_promotion < a.prix;
  const reduction = promo ? (a.pourcentage_reduction || 100 - Math.round((a.prix_promotion * 100) / a.prix)) : 0;
  return (
    <div className="flex items-center justify-between gap-3 rounded-2xl bg-linear-to-r from-primaire/4 to-secondaire/4 p-4">
      {promo ? (
        <>
          <div>
            <p className="text-ewg-lg leading-[1.2] text-primaire/40 line-through decoration-primaire/40">{formatNombre(a.prix)} FCFA</p>
            <p className="prix-heros text-erreur">{formatNombre(a.prix_promotion)} FCFA</p>
          </div>
          <span className="rounded-xl bg-erreur/10 px-3 py-1.5 text-ewg-lg font-extrabold text-erreur">-{reduction}%</span>
        </>
      ) : (
        <p className="prix-heros text-primaire">{formatNombre(a.prix)} FCFA</p>
      )}
    </div>
  );
}

/** `_buildDescription` : libellé 14/600, texte 14 replié à 3 lignes, « Voir plus / Voir moins ». */
export function BlocDescription({ texte }: { texte: string }) {
  const [ouvert, setOuvert] = useState(false);
  const long = texte.length > 160 || texte.split("\n").length > 3;
  return (
    <section>
      <h2 className="mb-1.5 text-ewg-base font-semibold text-primaire/60">Description</h2>
      <p className={`whitespace-pre-line text-ewg-base leading-normal text-primaire/70 ${ouvert ? "" : "line-clamp-3"}`}>{texte}</p>
      {long && (
        <button type="button" onClick={() => setOuvert((o) => !o)} className="mt-1 text-ewg-md font-semibold text-secondaire">
          {ouvert ? "Voir moins" : "Voir plus"}
        </button>
      )}
    </section>
  );
}

/**
 * `_buildBoutiqueLink` : encart turquoise à 8 %, bord 25 %, pastille vitrine,
 * « Vendu par », flèche ; ouvre la vitrine de la boutique, d'où la flèche
 * retour ramène à cette fiche.
 */
export function BlocBoutique({ nom, certifiee, href }: { nom: string; certifiee: boolean; href: string }) {
  return (
    <LienAvant
      href={href}
      aria-label={`Voir la boutique ${nom}`}
      className="flex items-center gap-3 rounded-[14px] border border-secondaire/25 bg-secondaire/8 px-3.5 py-3 transition-colors active:bg-secondaire/15"
    >
      <span className="flex h-10 w-10 items-center justify-center rounded-full bg-secondaire/15 text-secondaire">
        <Icone nom="storefront_rounded" taille={20} />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-ewg-xs font-medium text-primaire/55">Vendu par</p>
        <p className="flex items-center gap-1 text-ewg-base font-bold text-primaire">
          <span className="min-w-0 truncate">{nom}</span>
          {certifiee && <Icone nom="verified_rounded" taille={16} className="shrink-0 text-secondaire-fonce" libelle="Boutique certifiée" />}
        </p>
      </div>
      <Icone nom="arrow_forward_ios_rounded" taille={16} className="shrink-0 text-secondaire" />
    </LienAvant>
  );
}

type PropsVariantes = { article: Article; choisie: string | null; onChoisir: (id: string) => void };

/**
 * « Choisir une variation » : barre turquoise + titre 16/700, vignettes de
 * 72 px (bord 2 px turquoise et coche quand choisie, 200 ms), libellé et stock.
 */
export function BlocVariantes({ article: a, choisie, onChoisir }: PropsVariantes) {
  const hydrate = useEstHydrate();
  // Relu pour que « déjà au panier » suive les ajouts.
  usePanierStore((s) => s.lignes);
  return (
    <section>
      <div className="flex items-center gap-2">
        <span aria-hidden className="h-5 w-1 rounded-lg bg-secondaire" />
        <h2 className="text-ewg-lg font-bold text-primaire">Choisir une variation</h2>
      </div>
      <ul className="-mx-4 mt-3.5 flex gap-2.5 overflow-x-auto px-4 pb-1 scrollbar-none">
        {a.variations.map((v, i) => {
          const actif = v.id === choisie;
          const deja = hydrate ? quantiteAuPanier(a.id, v.id) : 0;
          const etat = v.stock <= 0 ? "en rupture" : deja >= v.stock ? "déjà au panier" : `${v.stock} en stock`;
          const libelle = [v.taille, v.couleur].filter(Boolean).join(" · ") || `Variation ${i + 1}`;
          return (
            <li key={v.id} className="w-21 shrink-0">
              <button type="button" onClick={() => onChoisir(v.id)} aria-pressed={actif} className="w-full text-left">
                <span
                  className={`relative block h-18 w-18 rounded-2xl bg-white p-1 transition-all duration-200 ${
                    actif ? "border-2 border-secondaire" : "border border-primaire/10"
                  } ${v.stock <= 0 ? "grayscale" : ""}`}
                >
                  <span className="flex h-full w-full items-center justify-center overflow-hidden rounded-xl bg-primaire/5 text-primaire/30">
                    {v.image ? (
                      // eslint-disable-next-line @next/next/no-img-element -- vignette 72 px
                      <img src={v.image} alt="" className="h-full w-full object-cover" loading="lazy" />
                    ) : (
                      <Icone nom="image_outlined" taille={22} />
                    )}
                  </span>
                  {actif && (
                    <span className="fondu-phase absolute -right-1.5 -top-1.5 flex h-5 w-5 items-center justify-center rounded-full border-2 border-white bg-secondaire text-white">
                      <Icone nom="check" taille={12} />
                    </span>
                  )}
                </span>
                <span className="mt-1.5 block truncate text-ewg-xs font-semibold text-primaire">{libelle}</span>
                <span className={`block text-ewg-xs ${v.stock <= 0 || deja >= v.stock ? "text-erreur" : "text-texte-secondaire"}`}>{etat}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
