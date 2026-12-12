import { lireStatutPaiement } from "@/lib/paiement/client";
import { usePanierStore } from "@/stores/panierStore";

/**
 * Trace du dernier paiement lancé, miroir de `PaiementEnAttenteStore` et
 * `reconciliation_panier.dart` d'ewg.
 *
 * Sans elle, un client qui quitte l'écran de suivi avant la confirmation
 * garderait au panier des articles déjà payés, prêts à repartir en commande.
 * Le serveur est seul juge de l'issue : on l'interroge à l'ouverture du panier.
 */

const CLE = "ewg-paiement-en-attente";

interface PaiementEnAttente {
  paiementId: string;
  /** Clés des lignes du panier concernées (`article::variation`). */
  cles: string[];
}

export function memoriserPaiement(p: PaiementEnAttente): void {
  try {
    localStorage.setItem(CLE, JSON.stringify(p));
  } catch {
    // Stockage indisponible : la réconciliation ne pourra pas se faire, le
    // client retirera lui-même les articles. Rien de plus grave.
  }
}

function lire(): PaiementEnAttente | null {
  try {
    const brut = localStorage.getItem(CLE);
    if (!brut) return null;
    const o: unknown = JSON.parse(brut);
    if (typeof o !== "object" || o === null) return null;
    const { paiementId, cles } = o as Record<string, unknown>;
    if (typeof paiementId !== "string" || !Array.isArray(cles)) return null;
    return { paiementId, cles: cles.filter((c): c is string => typeof c === "string") };
  } catch {
    return null;
  }
}

function effacer(): void {
  try {
    localStorage.removeItem(CLE);
  } catch {
    // ignoré : voir memoriserPaiement
  }
}

/** Retire du panier les articles d'un paiement validé (depuis l'écran de suivi). */
export function retirerArticlesPayes(paiementId: string): void {
  const p = lire();
  if (!p || p.paiementId !== paiementId) return;
  usePanierStore.getState().retirerPlusieurs(p.cles);
  effacer();
}

/** Oublie la trace d'un paiement échoué : les articles restent au panier pour réessayer. */
export function oublierPaiement(paiementId: string): void {
  const p = lire();
  if (p?.paiementId === paiementId) effacer();
}

/**
 * Réconciliation silencieuse à l'ouverture du panier. Une erreur réseau la
 * reporte simplement à la prochaine ouverture.
 */
export async function reconcilierPanier(): Promise<void> {
  const p = lire();
  if (!p) return;
  const etat = await lireStatutPaiement(p.paiementId);
  if (!etat) return;
  if (etat.statut === "Validé") retirerArticlesPayes(p.paiementId);
  else if (etat.statut === "Echoué" || etat.statut === "Remboursée") effacer();
}
