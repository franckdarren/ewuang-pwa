"use client";

import { useState } from "react";
import type { Article } from "@/lib/catalogue/types";
import { BarreAchat } from "./BarreAchat";
import { GalerieFiche } from "./GalerieFiche";
import { BlocBoutique, BlocDescription, BlocPrix, BlocVariantes } from "./BlocsFiche";

/**
 * `ArticleDetailPage` d'ewg : galerie plein cadre (42 % de l'écran) avec ses
 * boutons ronds, puis une feuille blanche arrondie 28 qui la chevauche —
 * titre 24/800, prix, description, boutique, variantes — et la barre d'achat
 * fixée en bas. La variante choisie est partagée entre vignettes et barre.
 */
export function FicheArticle({ article: a }: { article: Article }) {
  const [variationId, setVariationId] = useState<string | null>(
    () => a.variations.find((v) => v.stock > 0)?.id ?? a.variations[0]?.id ?? null,
  );
  const variation = a.variations.find((v) => v.id === variationId) ?? null;

  return (
    <>
      <GalerieFiche article={a} />
      <main
        className="relative -mt-7 flex-1 rounded-t-[28px] bg-white px-4 pt-6"
        // Laisse défiler le contenu au-dessus de la barre d'achat fixe (~180 px).
        style={{ paddingBottom: "calc(env(safe-area-inset-bottom) + 180px)" }}
      >
        <div className="mx-auto max-w-3xl">
          <h1 className="text-ewg-xxxl font-extrabold leading-[1.2] text-primaire">{a.nom}</h1>
          <div className="mt-3">
            <BlocPrix article={a} />
          </div>
          {a.description && (
            <div className="mt-5">
              <BlocDescription texte={a.description} />
            </div>
          )}
          {a.vendeur && (
            <div className="mt-4">
              <BlocBoutique
                nom={a.vendeur.name}
                certifiee={a.vendeur.is_certified}
                href={`/boutiques/${encodeURIComponent(a.user_id)}?depuis=${encodeURIComponent(`/article/${a.id}`)}`}
              />
            </div>
          )}
          {a.variations.length > 0 && (
            <div className="mt-6">
              <BlocVariantes article={a} choisie={variationId} onChoisir={setVariationId} />
            </div>
          )}
        </div>
      </main>
      <BarreAchat article={a} variation={variation} />
    </>
  );
}
