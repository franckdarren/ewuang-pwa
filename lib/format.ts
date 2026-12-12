import type { Article, Variation } from "@/lib/catalogue/types";

const FCFA = new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 0 });

/** « 20 000 » — nombre seul, quand l'unité est posée à part. */
export function formatNombre(n: number): string {
  return FCFA.format(Math.round(n));
}

/** « 20 000 FCFA ». Espaces insécables : le montant ne se coupe jamais en fin de ligne. */
export function formatFcfa(montant: number): string {
  return `${FCFA.format(Math.round(montant))} FCFA`;
}

/**
 * Prix réellement facturé : même règle que `paiements/initiate.ts` — une
 * promotion sans prix promotionnel valide retombe sur le prix normal.
 */
export function prixEffectif(a: Pick<Article, "prix" | "prix_promotion" | "is_promotion">): number {
  return a.is_promotion && a.prix_promotion > 0 ? a.prix_promotion : a.prix;
}

export function estEnPromotion(a: Pick<Article, "prix" | "prix_promotion" | "is_promotion">): boolean {
  return a.is_promotion && a.prix_promotion > 0 && a.prix_promotion < a.prix;
}

/** Stock disponible : celui de la variation choisie, sinon celui de l'article. */
export function stockDisponible(a: Pick<Article, "stock">, v: Variation | null): number {
  return v ? v.stock : a.stock;
}

/** « 46 · marron » — libellé d'une variation. */
export function libelleVariation(v: Pick<Variation, "taille" | "couleur">): string {
  return [v.taille, v.couleur?.replace(/[\s,]+$/, "")].filter(Boolean).join(" · ");
}
