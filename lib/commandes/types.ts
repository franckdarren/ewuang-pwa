import { lireListe, lireNombre, lireObjet, lireTexte } from "@/lib/catalogue/types";
import { normaliser } from "@/lib/statuts";

/**
 * Commandes du client, telles que `GET /commandes/user` les renvoie : des
 * groupes (un panier payé en une fois), chacun avec une sous-commande par
 * boutique — son statut, sa livraison ou son code de retrait.
 */

export interface LigneCommande {
  articleId: string | null;
  nom: string;
  image: string | null;
  variation: string;
  quantite: number;
  prixUnitaire: number;
}

export interface Livraison {
  statut: string;
  codeLivraison: string | null;
  adresse: string;
  ville: string;
}

export interface Boutique {
  nom: string;
  adresse: string | null;
  telephone: string | null;
  ouverture: string | null;
  fermeture: string | null;
}

export interface SousCommande {
  id: string;
  numero: string;
  statut: string;
  livrable: boolean;
  codeRetrait: string | null;
  preteAt: string | null;
  boutique: Boutique | null;
  lignes: LigneCommande[];
  livraison: Livraison | null;
}

export interface GroupeCommande {
  id: string;
  numero: string;
  total: number;
  fraisLivraison: number;
  creeLe: string;
  statut: string;
  sousCommandes: SousCommande[];
}

export interface PageCommandes {
  groupes: GroupeCommande[];
  page: number;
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

function lireLivraison(v: unknown): Livraison | null {
  // `livraisons (*)` revient en tableau (relation 1-n) ; on garde la plus récente.
  const liste = Array.isArray(v) ? v : v ? [v] : [];
  const o = lireObjet(liste[liste.length - 1]);
  const statut = lireTexte(o.statut);
  if (!statut) return null;
  return {
    statut,
    codeLivraison: lireTexte(o.code_livraison)?.trim() || null,
    adresse: lireTexte(o.adresse) ?? "",
    ville: lireTexte(o.ville) ?? "",
  };
}

function lireSousCommande(v: unknown): SousCommande | null {
  const o = lireObjet(v);
  const id = lireTexte(o.id);
  if (!id) return null;
  const vendeur = lireObjet(o.vendeur);
  return {
    id,
    numero: lireTexte(o.numero) ?? "",
    statut: lireTexte(o.statut) ?? "En attente",
    // Colonne `"isLivrable"` ; absente sur les très anciennes commandes = livrée.
    livrable: o.isLivrable !== false,
    codeRetrait: lireTexte(o.code_retrait),
    preteAt: lireTexte(o.prete_at),
    boutique: lireTexte(vendeur.name)
      ? {
          nom: lireTexte(vendeur.name) ?? "",
          adresse: lireTexte(vendeur.address),
          telephone: lireTexte(vendeur.phone),
          ouverture: lireTexte(vendeur.heure_ouverture),
          fermeture: lireTexte(vendeur.heure_fermeture),
        }
      : null,
    lignes: lireListe(o.commande_articles).map(lireLigne),
    livraison: lireLivraison(o.livraisons),
  };
}

export function lirePageCommandes(v: unknown): PageCommandes {
  const o = lireObjet(v);
  const pagination = lireObjet(o.pagination);
  return {
    groupes: lireListe(o.groupes)
      .map((g) => {
        const x = lireObjet(g);
        const id = lireTexte(x.id);
        if (!id) return null;
        return {
          id,
          numero: lireTexte(x.numero) ?? "",
          total: lireNombre(x.prix_total),
          fraisLivraison: lireNombre(x.frais_livraison),
          creeLe: lireTexte(x.created_at) ?? "",
          statut: lireTexte(x.statut_global) ?? "En attente",
          sousCommandes: lireListe(x.sous_commandes)
            .map(lireSousCommande)
            .filter((s): s is SousCommande => s !== null),
        };
      })
      .filter((g): g is GroupeCommande => g !== null),
    page: lireNombre(pagination.page) || 1,
    totalPages: lireNombre(pagination.totalPages),
  };
}

/**
 * Le code à redonner au livreur n'existe qu'entre « Colis récupéré » et la
 * remise (règle d'ewg) : après, l'afficher laisserait croire qu'il reste
 * quelque chose à faire.
 */
export function codeReception(l: Livraison | null): string | null {
  if (!l?.codeLivraison) return null;
  const s = normaliser(l.statut);
  return s === "livree" || s === "annulee" ? null : l.codeLivraison;
}
