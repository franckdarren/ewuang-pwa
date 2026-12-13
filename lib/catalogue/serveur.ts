import "server-only";
import { cacheLife } from "next/cache";
import { API_URL } from "@/lib/config";
import {
  lireArticle,
  lireArticles,
  lireCategorie,
  lireListe,
  lireObjet,
  type Article,
  type Categorie,
  type PageArticles,
} from "@/lib/catalogue/types";

/**
 * Lectures publiques du catalogue, faites **par le serveur de la PWA** et mises
 * en cache : la page arrive au téléphone déjà rendue, sans attendre un aller-
 * retour API depuis le réseau mobile. Ces routes n'ont pas de rate-limit côté
 * ewuang-web, et aucune ne dépend de l'utilisateur.
 *
 * Stock et prix affichés peuvent dater d'une minute : le panier est resynchronisé
 * (`/panier/synchroniser`) avant tout paiement, et `paiements/initiate` recalcule
 * tout de son côté.
 *
 * Deux étages : `lu()` est mis en cache et **lève** sur une panne (une erreur
 * n'est pas mémorisée, la requête suivante retente) ; les fonctions exportées
 * rattrapent l'erreur et rendent une valeur vide — jamais une page cassée, et
 * jamais une liste vide gardée en cache pendant des minutes.
 */

const PAR_PAGE = 20;

type Duree = "minutes" | "hours";

async function lu(chemin: string, duree: Duree): Promise<unknown> {
  "use cache";
  // Une surcharge par profil : une union ne correspond à aucune.
  if (duree === "hours") cacheLife("hours");
  else cacheLife("minutes");
  const res = await fetch(`${API_URL}${chemin}`, { headers: { Accept: "application/json" } });
  if (!res.ok) throw new Error(`${chemin} a répondu ${res.status}`);
  return res.json();
}

async function sansPanne<T>(chemin: string, duree: Duree, defaut: T, lire: (d: unknown) => T): Promise<T> {
  try {
    return lire(await lu(chemin, duree));
  } catch (err) {
    console.error("[catalogue]", err);
    return defaut;
  }
}

export function categories(): Promise<Categorie[]> {
  return sansPanne("/categories/tree", "hours", [], (d) =>
    lireListe(lireObjet(d).categories)
      .map(lireCategorie)
      .filter((c): c is Categorie => c !== null),
  );
}

export function nouveautes(): Promise<Article[]> {
  return sansPanne("/articles/new?limit=12", "minutes", [], lireArticles);
}

export function promotions(): Promise<Article[]> {
  return sansPanne("/articles/promotions?limit=12", "minutes", [], lireArticles);
}

function pageDepuis(d: unknown, page: number): PageArticles {
  const o = lireObjet(d);
  const articles = lireArticles(o.articles ?? o.data);
  // `list` et `category` renvoient `hasMore` ; `search` non : on déduit d'une page pleine.
  const aSuite = typeof o.hasMore === "boolean" ? o.hasMore : articles.length === PAR_PAGE;
  return { articles, page, aSuite };
}

const pageVide = (page: number): PageArticles => ({ articles: [], page, aSuite: false });

export function pageArticles(page: number): Promise<PageArticles> {
  return sansPanne(`/articles/list?page=${page}&perPage=${PAR_PAGE}`, "minutes", pageVide(page), (d) =>
    pageDepuis(d, page),
  );
}

export function pageCategorie(categorieId: string, page: number): Promise<PageArticles> {
  return sansPanne(
    `/articles/category/${encodeURIComponent(categorieId)}?page=${page}&perPage=${PAR_PAGE}`,
    "minutes",
    pageVide(page),
    (d) => pageDepuis(d, page),
  );
}

export function recherche(q: string, page: number): Promise<PageArticles> {
  return sansPanne(
    `/articles/search?q=${encodeURIComponent(q)}&page=${page}&perPage=${PAR_PAGE}`,
    "minutes",
    pageVide(page),
    (d) => pageDepuis(d, page),
  );
}

/** `null` : article introuvable **ou** API en panne — la page affiche « indisponible ». */
export function article(id: string): Promise<Article | null> {
  return sansPanne(`/articles/${encodeURIComponent(id)}`, "minutes", null, lireArticle);
}

/** Vitrine publique d'une boutique (`BoutiqueInfo` d'ewg). */
export interface Vitrine {
  id: string;
  nom: string;
  logo: string | null;
  description: string | null;
  adresse: string | null;
  ouverture: string | null;
  fermeture: string | null;
  certifiee: boolean;
}

/**
 * `null` : boutique inconnue, désactivée **ou** API en panne. Lue dans
 * `/boutiques/list` (publique, sans e-mail ni téléphone) comme le fait ewg :
 * `/users/[id]` exige une session.
 */
export function vitrine(id: string): Promise<Vitrine | null> {
  return sansPanne("/boutiques/list", "minutes", null, (d) => {
    const o = lireListe(d)
      .map(lireObjet)
      .find((b) => b.id === id);
    if (!o) return null;
    const t = (v: unknown) => (typeof v === "string" && v.trim() ? v.trim() : null);
    return {
      id,
      nom: t(o.name) ?? "Boutique",
      logo: t(o.url_logo),
      description: t(o.description),
      adresse: t(o.address),
      ouverture: t(o.heure_ouverture),
      fermeture: t(o.heure_fermeture),
      certifiee: o.is_certified === true,
    };
  });
}

/** Articles en vente d'une boutique (archivés exclus par l'API). */
export function articlesBoutique(id: string): Promise<Article[]> {
  return sansPanne(`/articles/user/${encodeURIComponent(id)}`, "minutes", [], lireArticles);
}
