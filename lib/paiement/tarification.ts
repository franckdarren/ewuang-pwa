import { API_URL } from "@/lib/config";
import { lireListe, lireNombre, lireObjet, lireTexte } from "@/lib/catalogue/types";

/**
 * Zones et barème servis par `GET /zones-livraison/list` — source unique côté
 * serveur (`app/lib/tarification.ts`). Les valeurs de repli ne servent qu'à
 * garder un affichage cohérent si l'appel échoue ; le serveur calcule le
 * montant réellement débité.
 */

export interface Zone {
  id: string;
  ville: string;
  tarif: number;
}

export interface Bareme {
  plafondLivraison: number;
  tauxFraisTransaction: number;
  delaiRetraitHeures: number;
}

export const BAREME_DEFAUT: Bareme = { plafondLivraison: 5000, tauxFraisTransaction: 0.03, delaiRetraitHeures: 48 };

export async function chargerZones(): Promise<{ zones: Zone[]; bareme: Bareme } | null> {
  try {
    const res = await fetch(`${API_URL}/zones-livraison/list`);
    if (!res.ok) return null;
    const o = lireObjet(await res.json());
    const zones = lireListe(o.zones)
      .map((z) => lireObjet(z))
      .filter((z) => z.is_active !== false)
      .map((z) => ({ id: lireTexte(z.id) ?? "", ville: lireTexte(z.ville) ?? "", tarif: lireNombre(z.tarif) }))
      .filter((z) => z.id && z.ville);
    const t = lireObjet(o.tarification);
    return {
      zones,
      bareme: {
        plafondLivraison: lireNombre(t.plafond_livraison) || BAREME_DEFAUT.plafondLivraison,
        tauxFraisTransaction: lireNombre(t.taux_frais_transaction) || BAREME_DEFAUT.tauxFraisTransaction,
        delaiRetraitHeures: lireNombre(t.delai_retrait_heures) || BAREME_DEFAUT.delaiRetraitHeures,
      },
    };
  } catch {
    return null;
  }
}

/** Calqué sur `initiate.ts` : tarif de zone × boutiques distinctes, plafonné. */
export function fraisLivraison(zone: Zone | null, nbBoutiques: number, bareme: Bareme): number {
  if (!zone) return 0;
  return Math.min(zone.tarif * Math.max(1, nbBoutiques), bareme.plafondLivraison);
}

/** Indicatif : prélevé par l'opérateur en plus, jamais envoyé à la passerelle. */
export function fraisTransaction(total: number, bareme: Bareme): number {
  return Math.round(total * bareme.tauxFraisTransaction);
}
