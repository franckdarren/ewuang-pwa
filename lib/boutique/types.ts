import { lireListe, lireNombre, lireObjet, lireTexte } from "@/lib/catalogue/types";
import type { LigneCommande } from "@/lib/commandes/types";

/**
 * Espace Boutique. La boutique voit **son prix de vente** (prix unitaire ×
 * quantité), jamais la commission ni le bénéfice net : deux montants côte à
 * côte donneraient la marge de la plateforme.
 */

export interface CommandeBoutique {
  id: string;
  numero: string;
  statut: string;
  livrable: boolean;
  creeLe: string;
  preteAt: string | null;
  adresse: string | null;
  commentaire: string | null;
  client: { nom: string; telephone: string | null } | null;
  lignes: LigneCommande[];
}

export interface PageCommandesBoutique {
  commandes: CommandeBoutique[];
  total: number;
  totalPages: number;
}

function lireLigne(v: unknown): LigneCommande {
  const o = lireObjet(v);
  const article = lireObjet(o.articles);
  const variation = lireObjet(o.variations);
  return {
    articleId: lireTexte(article.id),
    nom: lireTexte(article.nom) ?? "Article",
    image: lireTexte(variation.image) ?? lireTexte(article.image_principale),
    variation: [lireTexte(variation.taille), lireTexte(variation.couleur)].filter(Boolean).join(" · "),
    quantite: lireNombre(o.quantite) || 1,
    prixUnitaire: lireNombre(o.prix_unitaire),
  };
}

export function lirePageCommandesBoutique(v: unknown): PageCommandesBoutique {
  const o = lireObjet(v);
  const p = lireObjet(o.pagination);
  return {
    commandes: lireListe(o.commandes)
      .map((c) => {
        const x = lireObjet(c);
        const id = lireTexte(x.id);
        if (!id) return null;
        const client = lireObjet(x.users);
        return {
          id,
          numero: lireTexte(x.numero) ?? "",
          statut: lireTexte(x.statut) ?? "En attente",
          livrable: x.isLivrable !== false,
          creeLe: lireTexte(x.created_at) ?? "",
          preteAt: lireTexte(x.prete_at),
          adresse: lireTexte(x.adresse_livraison),
          commentaire: lireTexte(x.commentaire),
          client: lireTexte(client.name) ? { nom: lireTexte(client.name) ?? "", telephone: lireTexte(client.phone) } : null,
          lignes: lireListe(x.commande_articles).map(lireLigne),
        };
      })
      .filter((c): c is CommandeBoutique => c !== null),
    total: lireNombre(p.total),
    totalPages: lireNombre(p.totalPages),
  };
}

/** Nombre total seul (`?limit=1`), pour les compteurs du tableau de bord. */
export function lireTotal(v: unknown): number {
  return lireNombre(lireObjet(lireObjet(v).pagination).total);
}

export interface ReclamationBoutique {
  id: string;
  statut: string;
  description: string;
  reponse: string | null;
  reponseVendeur: string | null;
  client: string;
  numeroCommande: string;
  creeLe: string;
}

export function lireReclamationsBoutique(v: unknown): ReclamationBoutique[] {
  return lireListe(lireObjet(v).reclamations)
    .map((r) => {
      const o = lireObjet(r);
      const id = lireTexte(o.id);
      if (!id) return null;
      return {
        id,
        statut: lireTexte(o.statut) ?? "",
        description: lireTexte(o.description) ?? "",
        reponse: lireTexte(o.reponse),
        reponseVendeur: lireTexte(o.reponse_vendeur),
        client: lireTexte(lireObjet(o.users).name) ?? "Client",
        numeroCommande: lireTexte(lireObjet(o.commandes).numero) ?? "",
        creeLe: lireTexte(o.created_at) ?? "",
      };
    })
    .filter((r): r is ReclamationBoutique => r !== null);
}

export interface RemboursementVendeur {
  id: string;
  statut: string;
  motif: string;
  montant: number;
  decision: string | null;
  motifVendeur: string | null;
  echeance: string | null;
  client: string;
  numeroCommande: string;
  creeLe: string;
}

export function lireRemboursementsVendeur(v: unknown): RemboursementVendeur[] {
  return lireListe(lireObjet(v).remboursements)
    .map((r) => {
      const o = lireObjet(r);
      const id = lireTexte(o.id);
      if (!id) return null;
      return {
        id,
        statut: lireTexte(o.statut) ?? "",
        motif: lireTexte(o.motif) ?? "",
        montant: lireNombre(o.montant),
        decision: lireTexte(o.decision_vendeur),
        motifVendeur: lireTexte(o.motif_vendeur),
        echeance: lireTexte(o.vendeur_deadline),
        client: lireTexte(lireObjet(o.client).name) ?? "Client",
        numeroCommande: lireTexte(lireObjet(o.commandes).numero) ?? "",
        creeLe: lireTexte(o.created_at) ?? "",
      };
    })
    .filter((r): r is RemboursementVendeur => r !== null);
}

/** Miroir de `CLOS` (reclamations/[id]/reponse-vendeur.ts) — le serveur reste juge. */
export function reclamationClose(statut: string): boolean {
  return ["Résolue", "Rejetée", "Remboursée"].includes(statut);
}
