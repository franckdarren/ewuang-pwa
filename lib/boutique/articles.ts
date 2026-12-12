import { apiEnvoyer, apiFetch, messageErreur } from "@/lib/apiFetch";
import { lireListe, lireObjet, lireTexte } from "@/lib/catalogue/types";
import { compresserImage } from "@/lib/boutique/images";

/**
 * Création et modification d'articles, même enchaînement qu'ewg
 * (`ArticleBloc`) : l'upload ne touche pas à la base, il faut donc
 *   1. créer l'article (et ses variantes) ;
 *   2. envoyer la photo principale, puis l'écrire sur l'article ;
 *   3. envoyer la photo de chaque variante, puis l'écrire sur la variante.
 *
 * Une fois l'article créé, un échec de photo n'annule rien (rejouer créerait
 * un doublon) : il est remonté pour être affiché, l'article restant modifiable.
 */

export interface ChampsArticle {
  nom: string;
  description: string;
  categorieId: string;
  prix: number;
  /** null : pas de promotion. */
  prixPromotion: number | null;
  madeInGabon: boolean;
  /** Stock d'un article sans variante. Ignoré par le serveur s'il en a. */
  stock: number;
}

export interface VarianteSaisie {
  /** Absent : variante à créer. */
  id?: string;
  taille: string;
  couleur: string;
  stock: number;
  /** Nouvelle photo choisie, à envoyer. */
  photo: File | null;
}

/** Corps commun create/update. Le pourcentage est calculé ici, jamais saisi : il ne peut pas contredire les prix. */
export function corpsArticle(c: ChampsArticle): Record<string, unknown> {
  const promo = c.prixPromotion !== null && c.prixPromotion > 0 && c.prixPromotion < c.prix;
  return {
    nom: c.nom.trim(),
    description: c.description.trim(),
    categorie_id: c.categorieId,
    prix: c.prix,
    is_promotion: promo,
    prix_promotion: promo ? c.prixPromotion : 0,
    pourcentage_reduction: promo && c.prixPromotion !== null ? Math.round(((c.prix - c.prixPromotion) / c.prix) * 100) : 0,
    made_in_gabon: c.madeInGabon,
    stock: c.stock,
  };
}

/** Envoie une photo (compressée) et renvoie son URL publique. */
export async function televerserPhoto(articleId: string, photo: File, type: "principale" | "gallery", index?: number): Promise<string> {
  const corps = new FormData();
  corps.append("file", await compresserImage(photo), "photo.jpg");
  corps.append("article_id", articleId);
  corps.append("type", type);
  if (index !== undefined) corps.append("index", String(index));
  const res = await apiFetch("/upload/article", { method: "POST", body: corps });
  if (!res.ok) throw new Error(await messageErreur(res, "La photo n'a pas pu être envoyée."));
  const url = lireTexte(lireObjet(lireObjet(await res.json()).data).url);
  if (!url) throw new Error("Réponse inattendue à l'envoi de la photo.");
  return url;
}

async function photoPrincipale(articleId: string, photo: File): Promise<string | null> {
  try {
    const url = await televerserPhoto(articleId, photo, "principale");
    const r = await apiEnvoyer(`/articles/update/${articleId}`, "PATCH", { image_principale: url });
    return r.ok ? null : r.message;
  } catch (err) {
    return err instanceof Error ? err.message : "La photo principale n'a pas pu être envoyée.";
  }
}

async function photoVariante(articleId: string, varianteId: string, photo: File, index: number): Promise<string | null> {
  try {
    const url = await televerserPhoto(articleId, photo, "gallery", index);
    const r = await apiEnvoyer(`/variations/update/${varianteId}`, "PATCH", { image: url });
    return r.ok ? null : r.message;
  } catch (err) {
    return err instanceof Error ? err.message : "Une photo de variante n'a pas pu être envoyée.";
  }
}

export type ResultatArticle = { ok: true; articleId: string; avertissements: string[] } | { ok: false; message: string };

export async function creerArticle(
  champs: ChampsArticle,
  photo: File | null,
  variantes: VarianteSaisie[],
  progression: (etape: string) => void,
): Promise<ResultatArticle> {
  progression("Création de l'article…");
  const r = await apiEnvoyer(
    "/articles/create",
    "POST",
    {
      ...corpsArticle(champs),
      variations: variantes.map((v) => ({ taille: v.taille.trim() || undefined, couleur: v.couleur.trim() || undefined, stock: v.stock })),
    },
    "L'article n'a pas pu être créé.",
  );
  if (!r.ok) return r;
  const article = lireObjet(lireObjet(r.donnees).article);
  const articleId = lireTexte(article.id);
  if (!articleId) return { ok: false, message: "Réponse inattendue du serveur." };

  const avertissements: string[] = [];
  if (photo) {
    progression("Envoi de la photo principale…");
    const e = await photoPrincipale(articleId, photo);
    if (e) avertissements.push(`Photo principale : ${e}`);
  }

  // Variantes créées côté serveur, dans l'ordre envoyé : c'est ce qui permet
  // d'attacher chaque photo à la bonne variante.
  const crees = lireListe(article.variations).map((v) => lireTexte(lireObjet(v).id));
  for (let i = 0; i < variantes.length; i++) {
    const photoV = variantes[i].photo;
    const id = crees[i];
    if (!photoV || !id) continue;
    progression(`Photo de la variante ${i + 1}/${variantes.length}…`);
    const e = await photoVariante(articleId, id, photoV, i);
    if (e) avertissements.push(`Variante ${i + 1} : ${e}`);
  }
  return { ok: true, articleId, avertissements };
}

export async function modifierArticle(
  articleId: string,
  champs: ChampsArticle,
  photo: File | null,
  variantes: VarianteSaisie[],
  supprimees: string[],
  progression: (etape: string) => void,
): Promise<ResultatArticle> {
  progression("Enregistrement de l'article…");
  const r = await apiEnvoyer(`/articles/update/${articleId}`, "PATCH", corpsArticle(champs), "L'article n'a pas pu être enregistré.");
  if (!r.ok) return r;

  const avertissements: string[] = [];
  if (photo) {
    progression("Envoi de la photo principale…");
    const e = await photoPrincipale(articleId, photo);
    if (e) avertissements.push(`Photo principale : ${e}`);
  }

  for (const id of supprimees) {
    progression("Suppression de variantes…");
    const d = await apiEnvoyer(`/variations/delete/${id}`, "DELETE", undefined, "Une variante n'a pas pu être supprimée.");
    if (!d.ok) avertissements.push(d.message);
  }

  for (let i = 0; i < variantes.length; i++) {
    const v = variantes[i];
    progression(`Variante ${i + 1}/${variantes.length}…`);
    const champsV = { taille: v.taille.trim(), couleur: v.couleur.trim(), stock: v.stock };
    let id = v.id;
    if (id) {
      const u = await apiEnvoyer(`/variations/update/${id}`, "PATCH", champsV, "Une variante n'a pas pu être enregistrée.");
      if (!u.ok) avertissements.push(`Variante ${i + 1} : ${u.message}`);
    } else {
      const c = await apiEnvoyer("/variations/create", "POST", { article_id: articleId, ...champsV }, "Une variante n'a pas pu être ajoutée.");
      if (!c.ok) {
        avertissements.push(`Variante ${i + 1} : ${c.message}`);
        continue;
      }
      const o = lireObjet(c.donnees);
      id = lireTexte(lireObjet(o.variation ?? o.data ?? o).id) ?? undefined;
    }
    if (v.photo && id) {
      const e = await photoVariante(articleId, id, v.photo, i);
      if (e) avertissements.push(`Variante ${i + 1} : ${e}`);
    }
  }
  return { ok: true, articleId, avertissements };
}
