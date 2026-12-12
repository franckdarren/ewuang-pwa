import { API_URL } from "@/lib/config";
import { formatFcfa } from "@/lib/format";
import { lireListe, lireNombre, lireObjet, lireTexte } from "@/lib/catalogue/types";
import { cleLigne, type LignePanier } from "@/stores/panierStore";

/**
 * Réaligne le panier local sur le serveur (`POST /panier/synchroniser`,
 * Bearer facultatif), comme `PanierSyncService` d'ewg : prix courant, stock
 * courant, articles retirés ou désactivés.
 *
 * `null` : l'appel n'a pas abouti — le panier doit alors rester **intact**
 * (une liste vide en retirerait tout).
 */

export interface ResultatSynchro {
  lignes: LignePanier[];
  /** Une phrase par changement, à afficher telle quelle. Vide dans le cas courant. */
  changements: string[];
}

interface EtatServeur {
  existe: boolean;
  actif: boolean;
  prix: number;
  stock: number;
}

export async function synchroniserPanier(lignes: LignePanier[]): Promise<ResultatSynchro | null> {
  if (lignes.length === 0) return { lignes, changements: [] };

  let corps: unknown;
  try {
    const res = await fetch(`${API_URL}/panier/synchroniser`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        articles: lignes.map((l) => ({
          article_id: l.articleId,
          ...(l.variationId ? { variation_id: l.variationId } : {}),
        })),
      }),
    });
    if (!res.ok) return null;
    corps = await res.json();
  } catch {
    return null;
  }

  const etats = new Map<string, EtatServeur>();
  for (const brut of lireListe(lireObjet(corps).lignes)) {
    const o = lireObjet(brut);
    const cle = `${lireTexte(o.article_id) ?? ""}::${lireTexte(o.variation_id) ?? ""}`;
    etats.set(cle, {
      existe: o.existe === true,
      actif: o.actif === true,
      prix: lireNombre(o.prix_unitaire),
      stock: lireNombre(o.stock),
    });
  }

  const changements: string[] = [];
  const resultat: LignePanier[] = [];
  for (const l of lignes) {
    const e = etats.get(cleLigne(l));
    // Ligne absente de la réponse : on ne sait rien, on la garde telle quelle.
    if (!e) {
      resultat.push(l);
      continue;
    }
    if (!e.existe || !e.actif || e.stock <= 0) {
      changements.push(`« ${l.nom} » n'est plus disponible et a été retiré du panier.`);
      continue;
    }
    let ligne = l;
    if (e.prix > 0 && e.prix !== l.prix) {
      changements.push(`Le prix de « ${l.nom} » est passé de ${formatFcfa(l.prix)} à ${formatFcfa(e.prix)}.`);
      ligne = { ...ligne, prix: e.prix };
    }
    if (e.stock < l.quantite) {
      changements.push(`Il ne reste que ${e.stock} « ${l.nom} » : quantité ajustée.`);
      ligne = { ...ligne, quantite: e.stock };
    }
    resultat.push({ ...ligne, stockMax: e.stock });
  }

  return { lignes: resultat, changements };
}
