/**
 * Modèles du catalogue, tels que renvoyés par l'API d'ewuang-web, et leur
 * lecture défensive : une réponse inattendue donne un objet vide ou est
 * écartée, jamais une exception au milieu d'un rendu.
 */

export interface Variation {
  id: string;
  image: string | null;
  stock: number;
  taille: string | null;
  couleur: string | null;
}

export interface Vendeur {
  id: string;
  name: string;
  url_logo: string | null;
  is_certified: boolean;
}

export interface Article {
  id: string;
  nom: string;
  description: string;
  prix: number;
  prix_promotion: number;
  is_promotion: boolean;
  pourcentage_reduction: number;
  made_in_gabon: boolean;
  /** Boutique propriétaire (users.id). */
  user_id: string;
  categorie_id: string | null;
  image_principale: string | null;
  stock: number;
  video_url: string | null;
  variations: Variation[];
  vendeur: Vendeur | null;
}

export interface Categorie {
  id: string;
  nom: string;
  slug: string;
  image: string | null;
  parent_id: string | null;
  children: Categorie[];
}

export interface PageArticles {
  articles: Article[];
  page: number;
  aSuite: boolean;
}

type Brut = Record<string, unknown>;

function objet(v: unknown): Brut {
  return typeof v === "object" && v !== null && !Array.isArray(v) ? (v as Brut) : {};
}
function texte(v: unknown): string | null {
  return typeof v === "string" && v.length > 0 ? v : null;
}
function nombre(v: unknown): number {
  const n = typeof v === "number" ? v : typeof v === "string" ? Number(v) : NaN;
  return Number.isFinite(n) ? n : 0;
}
function liste(v: unknown): unknown[] {
  return Array.isArray(v) ? v : [];
}

function lireVariation(v: unknown): Variation | null {
  const o = objet(v);
  const id = texte(o.id);
  if (!id) return null;
  return {
    id,
    image: texte(o.image),
    stock: nombre(o.stock),
    taille: texte(o.taille),
    couleur: texte(o.couleur),
  };
}

function lireVendeur(v: unknown): Vendeur | null {
  const o = objet(v);
  const id = texte(o.id);
  if (!id) return null;
  return { id, name: texte(o.name) ?? "Boutique", url_logo: texte(o.url_logo), is_certified: o.is_certified === true };
}

export function lireArticle(v: unknown): Article | null {
  const o = objet(v);
  const id = texte(o.id);
  if (!id) return null;
  return {
    id,
    nom: texte(o.nom) ?? "Article",
    description: texte(o.description) ?? "",
    prix: nombre(o.prix),
    prix_promotion: nombre(o.prix_promotion),
    is_promotion: o.is_promotion === true,
    pourcentage_reduction: nombre(o.pourcentage_reduction),
    made_in_gabon: o.made_in_gabon === true,
    user_id: texte(o.user_id) ?? "",
    categorie_id: texte(o.categorie_id),
    image_principale: texte(o.image_principale),
    stock: nombre(o.stock),
    video_url: texte(o.video_url),
    variations: liste(o.variations).map(lireVariation).filter((x): x is Variation => x !== null),
    vendeur: lireVendeur(o.vendeur ?? o.users),
  };
}

export function lireArticles(v: unknown): Article[] {
  return liste(v).map(lireArticle).filter((x): x is Article => x !== null);
}

export function lireCategorie(v: unknown): Categorie | null {
  const o = objet(v);
  const id = texte(o.id);
  if (!id) return null;
  return {
    id,
    nom: texte(o.nom) ?? "Catégorie",
    slug: texte(o.slug) ?? id,
    image: texte(o.image),
    parent_id: texte(o.parent_id),
    children: liste(o.children).map(lireCategorie).filter((x): x is Categorie => x !== null),
  };
}

export { objet as lireObjet, liste as lireListe, nombre as lireNombre, texte as lireTexte };
