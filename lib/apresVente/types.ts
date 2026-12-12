import { lireListe, lireNombre, lireObjet, lireTexte } from "@/lib/catalogue/types";

/** Réclamations et remboursements du client (`/reclamations/user`, `/remboursements/user`). */

export interface Reclamation {
  id: string;
  statut: string;
  description: string;
  /** Réponse de l'administration au client. */
  reponse: string | null;
  reponseVendeur: string | null;
  numeroCommande: string;
  creeLe: string;
  /** Dernière évolution du dossier (prise en charge, clôture). */
  misAJour: string;
  /** Dossier soldé par un remboursement. */
  remboursementId: string | null;
}

export function lireReclamations(v: unknown): Reclamation[] {
  return lireListe(lireObjet(v).reclamations)
    .map((r) => {
      const o = lireObjet(r);
      const id = lireTexte(o.id);
      if (!id) return null;
      return {
        id,
        statut: lireTexte(o.statut) ?? "En attente de traitement",
        description: lireTexte(o.description) ?? "",
        reponse: lireTexte(o.reponse),
        reponseVendeur: lireTexte(o.reponse_vendeur),
        numeroCommande: lireTexte(lireObjet(o.commandes).numero) ?? "",
        creeLe: lireTexte(o.created_at) ?? "",
        misAJour: lireTexte(o.updated_at) ?? lireTexte(o.created_at) ?? "",
        remboursementId: lireTexte(o.remboursement_id),
      };
    })
    .filter((r): r is Reclamation => r !== null);
}

export interface Remboursement {
  id: string;
  statut: string;
  motif: string;
  montant: number;
  montantAccorde: number | null;
  motifVendeur: string | null;
  conclusion: string | null;
  boutique: string;
  numeroCommande: string;
  creeLe: string;
  misAJour: string;
  /** « Acceptée » | « Refusée », posée par la boutique. */
  decisionVendeur: string | null;
  /** Échéance de réponse de la boutique, au-delà de laquelle la demande part en arbitrage. */
  echeanceVendeur: string | null;
  rembourseLe: string | null;
}

export function lireRemboursements(v: unknown): Remboursement[] {
  return lireListe(lireObjet(v).remboursements)
    .map((r) => {
      const o = lireObjet(r);
      const id = lireTexte(o.id);
      if (!id) return null;
      return {
        id,
        statut: lireTexte(o.statut) ?? "En attente réponse vendeur",
        motif: lireTexte(o.motif) ?? "",
        montant: lireNombre(o.montant),
        montantAccorde: typeof o.montant_accorde === "number" ? o.montant_accorde : null,
        motifVendeur: lireTexte(o.motif_vendeur),
        conclusion: lireTexte(o.conclusion_admin),
        boutique: lireTexte(lireObjet(o.vendeur).name) ?? "Boutique",
        numeroCommande: lireTexte(lireObjet(o.commandes).numero) ?? "",
        creeLe: lireTexte(o.created_at) ?? "",
        misAJour: lireTexte(o.updated_at) ?? lireTexte(o.created_at) ?? "",
        decisionVendeur: lireTexte(o.decision_vendeur),
        echeanceVendeur: lireTexte(o.vendeur_deadline),
        rembourseLe: lireTexte(o.rembourse_le),
      };
    })
    .filter((r): r is Remboursement => r !== null);
}

/** Miroir de `STATUTS_REMBOURSABLES` (remboursements/create.ts) — le serveur reste juge. */
export const STATUTS_REMBOURSABLES = ["En préparation", "Prête pour livraison", "En cours de livraison", "Livrée"];

/** Seule une demande à laquelle la boutique n'a pas encore répondu peut être retirée. */
export const STATUT_ANNULABLE = "En attente réponse vendeur";
