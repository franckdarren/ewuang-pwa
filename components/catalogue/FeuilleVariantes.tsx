"use client";

import { useEffect, useRef } from "react";
import { Icone } from "@/components/ui/Icone";
import { afficherToast } from "@/components/ui/Toast";
import type { Article } from "@/lib/catalogue/types";
import { ajouterUneUnite, quantiteAuPanier } from "@/lib/panier/ajouter";

type Props = { article: Article; ouverte: boolean; onFermer: () => void };

/**
 * Feuille du bas de choix de variante (`_showVariationPicker` d'ewg) : poignée,
 * nom, consigne, une ligne par variante avec vignette et stock restant. La
 * fermer sans choisir le dit, comme ewg.
 */
export function FeuilleVariantes({ article, ouverte, onFermer }: Props) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (ouverte && !d.open) d.showModal();
    if (!ouverte && d.open) d.close();
  }, [ouverte]);

  function fermerSansChoix() {
    afficherToast(`Aucune variation choisie : ${article.nom} n'a pas été ajouté au panier`);
    onFermer();
  }

  return (
    <dialog
      ref={ref}
      onCancel={(e) => {
        e.preventDefault();
        fermerSansChoix();
      }}
      onClick={(e) => {
        // Toucher le voile (hors de la feuille) ferme, comme un modal Flutter.
        if (e.target === ref.current) fermerSansChoix();
      }}
      className="feuille-bas m-0 mt-auto w-full max-w-none rounded-t-3xl bg-white p-0 backdrop:bg-black/50"
    >
      <div className="px-5 pb-5 pt-3" style={{ paddingBottom: "calc(env(safe-area-inset-bottom) + 20px)" }}>
        <div className="mx-auto h-1 w-10 rounded-sm bg-primaire/15" />
        <h2 className="mt-4 line-clamp-2 text-ewg-lg font-bold text-primaire">{article.nom}</h2>
        <p className="mt-1 text-ewg-md leading-snug text-primaire/65">
          Choisissez une taille ou une couleur pour l&apos;ajouter au panier
        </p>
        <ul className="mt-3 max-h-[50dvh] space-y-2 overflow-y-auto">
          {article.variations.map((v) => {
            const restant = v.stock - quantiteAuPanier(article.id, v.id);
            const indisponible = restant <= 0;
            const libelle = [v.taille, v.couleur].filter(Boolean).join(" · ") || "Variation";
            return (
              <li key={v.id}>
                <button
                  type="button"
                  disabled={indisponible}
                  onClick={() => {
                    ajouterUneUnite(article, v);
                    onFermer();
                  }}
                  className="flex w-full items-center gap-3 rounded-xl border border-primaire/12 p-2 text-left disabled:opacity-45"
                >
                  <span className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-primaire/5 text-primaire">
                    {v.image ? (
                      // eslint-disable-next-line @next/next/no-img-element -- vignette 48 px
                      <img src={v.image} alt="" className="h-full w-full object-cover" loading="lazy" />
                    ) : (
                      <Icone nom="image_outlined" taille={20} />
                    )}
                  </span>
                  <span className="flex-1 text-ewg-base font-semibold text-primaire">{libelle}</span>
                  <span className={`text-ewg-sm font-semibold ${indisponible ? "text-erreur" : "text-succes"}`}>
                    {v.stock <= 0 ? "Rupture" : indisponible ? "Déjà au panier" : `${restant} en stock`}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    </dialog>
  );
}
