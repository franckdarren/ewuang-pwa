"use client";

import { useState } from "react";
import { Icone } from "@/components/ui/Icone";
import { afficherToast } from "@/components/ui/Toast";
import type { Article, Variation } from "@/lib/catalogue/types";
import { libelleVariation, prixEffectif } from "@/lib/format";
import { quantiteAuPanier } from "@/lib/panier/ajouter";
import { useEstHydrate } from "@/lib/useEstHydrate";
import { usePanierStore } from "@/stores/panierStore";

/**
 * `_buildBottomBar` d'ewg : feuille blanche fixée en bas (arrondi 24, ombre
 * vers le haut), « Sélectionné » + sélecteur de quantité, puis le bouton
 * « Ajouter au panier » de 52 px en dégradé primaire, qui s'enfonce (×0,95,
 * 120 ms) sous le doigt. Désactivé : « Rupture de stock » / « Déjà au panier ».
 */
export function BarreAchat({ article: a, variation }: { article: Article; variation: Variation | null }) {
  const hydrate = useEstHydrate();
  usePanierStore((s) => s.lignes); // suit les ajouts
  const [quantite, setQuantite] = useState(1);
  const aVariantes = a.variations.length > 0;
  const stock = variation ? variation.stock : a.stock;
  const deja = hydrate ? quantiteAuPanier(a.id, variation?.id ?? null) : 0;
  const restant = Math.max(0, stock - deja);
  const possible = (!aVariantes || variation !== null) && restant > 0;
  const qte = Math.min(Math.max(1, quantite), Math.max(1, restant));
  const libelle = possible ? "Ajouter au panier" : stock <= 0 ? "Rupture de stock" : "Déjà au panier";

  function ajouter() {
    if (!possible) return;
    usePanierStore.getState().ajouter({
      articleId: a.id,
      variationId: variation?.id ?? null,
      nom: a.nom,
      prix: prixEffectif(a),
      image: variation?.image ?? a.image_principale ?? null,
      libelleVariation: variation ? libelleVariation(variation) : "",
      quantite: qte,
      stockMax: stock,
      boutiqueId: a.user_id,
      boutiqueNom: a.vendeur?.name ?? "Boutique",
    });
    navigator.vibrate?.(10);
    afficherToast(deja > 0 ? `${a.nom} : ${deja + qte} au panier` : `${a.nom} ajouté au panier !`);
    setQuantite(1);
  }

  return (
    <div
      className="fixed inset-x-0 bottom-0 z-30 rounded-t-3xl bg-white px-5 pt-3 shadow-[0_-6px_20px_rgb(24_51_86/0.1)]"
      style={{ paddingBottom: "calc(env(safe-area-inset-bottom) + 12px)" }}
    >
      <div className="mx-auto max-w-3xl">
        <div className="flex items-center gap-3">
          <div className="min-w-0 flex-1">
            {variation && (
              <>
                <p className="text-ewg-xs font-medium text-primaire/50">Sélectionné</p>
                <p className="mt-0.5 truncate text-ewg-base font-bold text-primaire">{libelleVariation(variation) || "Variation"}</p>
              </>
            )}
          </div>
          <div role="group" aria-label={`Quantité: ${qte}`} className="flex h-9 items-center rounded-xl border border-primaire/10 bg-primaire/5">
            <button
              type="button"
              aria-label="Diminuer la quantité"
              disabled={qte <= 1}
              onClick={() => setQuantite(qte - 1)}
              className="flex h-9 w-10 items-center justify-center rounded-l-[11px] text-primaire disabled:text-primaire/25"
            >
              <Icone nom="remove_rounded" taille={18} />
            </button>
            <span className="w-8 text-center text-ewg-base font-bold tabular-nums text-primaire">{qte}</span>
            <button
              type="button"
              aria-label="Augmenter la quantité"
              disabled={qte >= restant}
              onClick={() => setQuantite(qte + 1)}
              className="flex h-9 w-10 items-center justify-center rounded-r-[11px] text-primaire disabled:text-primaire/25"
            >
              <Icone nom="add_rounded" taille={18} />
            </button>
          </div>
        </div>
        <button
          type="button"
          onClick={ajouter}
          disabled={!possible}
          aria-label={possible ? `Ajouter ${qte} article(s) au panier` : libelle}
          className="mt-2.5 flex h-13 w-full items-center justify-center gap-2 rounded-2xl bg-linear-to-r from-primaire to-primaire/85 text-ewg-base font-bold text-white shadow-[0_4px_12px_rgb(24_51_86/0.3)] transition-transform duration-[120ms] ease-in-out active:scale-95 disabled:bg-none disabled:bg-primaire/10 disabled:text-primaire/30 disabled:shadow-none"
        >
          <Icone nom={possible ? "add_shopping_cart_rounded" : "block_rounded"} taille={20} />
          {libelle}
        </button>
      </div>
    </div>
  );
}
