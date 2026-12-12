import { afficherToast } from "@/components/ui/Toast";
import type { Article, Variation } from "@/lib/catalogue/types";
import { libelleVariation, prixEffectif } from "@/lib/format";
import { cleLigne, usePanierStore } from "@/stores/panierStore";

/** Quantité déjà au panier pour un couple article / variante. */
export function quantiteAuPanier(articleId: string, variationId: string | null): number {
  const cle = cleLigne({ articleId, variationId });
  return usePanierStore.getState().lignes.find((l) => cleLigne(l) === cle)?.quantite ?? 0;
}

/**
 * Ajout d'une unité depuis une carte — `_addVariationToCart` d'ewg, mêmes
 * refus et mêmes messages. Renvoie vrai si l'article a été ajouté.
 */
export function ajouterUneUnite(article: Article, variation: Variation | null): boolean {
  const stock = variation ? variation.stock : article.stock;
  const deja = quantiteAuPanier(article.id, variation?.id ?? null);
  if (stock <= 0) {
    afficherToast("Cet article est en rupture de stock");
    return false;
  }
  if (deja >= stock) {
    afficherToast("Vous avez déjà le stock disponible dans votre panier");
    return false;
  }
  usePanierStore.getState().ajouter({
    articleId: article.id,
    variationId: variation?.id ?? null,
    nom: article.nom,
    prix: prixEffectif(article),
    image: variation?.image ?? article.image_principale ?? article.variations.find((v) => v.image)?.image ?? null,
    libelleVariation: variation ? libelleVariation(variation) : "",
    quantite: 1,
    stockMax: stock,
    boutiqueId: article.user_id,
    boutiqueNom: article.vendeur?.name ?? "Boutique",
  });
  // Vibration légère, comme Haptics.tap() — sans effet sur iOS Safari.
  navigator.vibrate?.(10);
  afficherToast(deja > 0 ? `${article.nom} : ${deja + 1} au panier` : `${article.nom} ajouté au panier !`);
  return true;
}
