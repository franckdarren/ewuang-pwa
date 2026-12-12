import { apiFetch, messageErreur } from "@/lib/apiFetch";
import { lireObjet, lireNombre, lireTexte } from "@/lib/catalogue/types";
import type { LignePanier } from "@/stores/panierStore";

/**
 * Paiement Mobile Money, même contrat qu'ewg (`PaiementService`) :
 * `POST /paiements/initiate` crée la commande et déclenche la demande sur le
 * téléphone du client en un appel ; `GET /paiements/:id/status` est interrogé
 * jusqu'à l'issue. Aucune redirection : le client valide sur son téléphone.
 */

export type Operateur = "airtel_money" | "moov_money";

/** Préfixes au Gabon — miroir de `PREFIXES_OPERATEUR` (bamboo/constants.ts). Le serveur revérifie. */
const PREFIXES: Record<Operateur, readonly string[]> = {
  airtel_money: ["074", "076", "077"],
  moov_money: ["062", "065", "066"],
};

/** « +241 77 12 34 56 », « 077123456 »… → « 077123456 », ou null si illisible. */
export function numeroLocal(saisie: string): string | null {
  let n = saisie.replace(/[\s.\-()]/g, "");
  if (n.startsWith("+241")) n = n.slice(4);
  else if (n.startsWith("00241")) n = n.slice(5);
  if (/^[1-9]\d{7}$/.test(n)) n = `0${n}`;
  return /^0\d{8}$/.test(n) ? n : null;
}

export function operateurDuNumero(numero: string): Operateur | null {
  const n = numeroLocal(numero);
  if (!n) return null;
  const prefixe = n.slice(0, 3);
  if (PREFIXES.airtel_money.includes(prefixe)) return "airtel_money";
  if (PREFIXES.moov_money.includes(prefixe)) return "moov_money";
  return null;
}

export interface DemandePaiement {
  operateur: Operateur;
  telephone: string;
  isLivrable: boolean;
  adresseLivraison: string;
  telephoneLivraison?: string;
  zoneLivraisonId?: string;
  commentaire: string;
  lignes: LignePanier[];
}

export type ResultatInitiation =
  | { ok: true; paiementId: string; numeroCommande: string | null; montant: number; message: string }
  | { ok: false; message: string };

export async function initierPaiement(d: DemandePaiement): Promise<ResultatInitiation> {
  const corps: Record<string, unknown> = {
    operateur: d.operateur,
    telephone: d.telephone,
    isLivrable: d.isLivrable,
    adresse_livraison: d.isLivrable ? d.adresseLivraison.trim() : "",
    commentaire: d.commentaire.trim(),
    articles: d.lignes.map((l) => ({
      article_id: l.articleId,
      ...(l.variationId ? { variation_id: l.variationId } : {}),
      quantite: l.quantite,
    })),
  };
  if (d.isLivrable && d.telephoneLivraison?.trim()) corps.telephone_livraison = d.telephoneLivraison.trim();
  if (d.isLivrable && d.zoneLivraisonId) corps.zone_livraison_id = d.zoneLivraisonId;

  let res: Response;
  try {
    res = await apiFetch("/paiements/initiate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(corps),
    });
  } catch {
    return { ok: false, message: "Connexion au serveur impossible. Vérifiez votre réseau et réessayez." };
  }
  if (res.status === 401) return { ok: false, message: "Votre session a expiré. Reconnectez-vous." };
  if (!res.ok) return { ok: false, message: await messageErreur(res, "Le paiement n'a pas pu être lancé.") };

  const o = lireObjet(await res.json());
  const paiementId = lireTexte(o.paiement_id);
  if (!paiementId) return { ok: false, message: "Réponse du serveur inattendue." };
  return {
    ok: true,
    paiementId,
    numeroCommande: lireTexte(o.commande_numero),
    montant: lireNombre(o.montant),
    message: lireTexte(o.message) ?? "Confirmez le paiement sur votre téléphone.",
  };
}

export type StatutPaiement = "En attente" | "Validé" | "Echoué" | "Remboursée";

export interface EtatPaiement {
  statut: StatutPaiement;
  montant: number;
  erreur: string | null;
}

/** `null` : réponse illisible ou réseau coupé — on réessaiera. */
export async function lireStatutPaiement(paiementId: string): Promise<EtatPaiement | null> {
  try {
    const res = await apiFetch(`/paiements/${encodeURIComponent(paiementId)}/status`, { cache: "no-store" });
    if (!res.ok) return null;
    const o = lireObjet(await res.json());
    const s = lireTexte(o.statut);
    const statut: StatutPaiement =
      s === "Validé" || s === "Echoué" || s === "Remboursée" ? s : "En attente";
    return { statut, montant: lireNombre(o.montant), erreur: lireTexte(o.erreur) };
  } catch {
    return null;
  }
}
