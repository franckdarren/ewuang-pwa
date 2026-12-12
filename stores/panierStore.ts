import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

/**
 * Panier, gardé **sur l'appareil** comme dans ewg (les routes `panier/*` du
 * serveur ne sont plus utilisées). Il fige prix et stock à l'ajout : avant tout
 * paiement, `synchroniserPanier` les réaligne sur le serveur, seul juge du
 * montant facturé.
 *
 * Données non sensibles (aucun jeton) : `localStorage` convient. Sur iOS, une
 * PWA non installée peut voir ce stockage purgé après 7 jours sans visite —
 * le client retrouve alors un panier vide, rien de plus.
 */

export interface LignePanier {
  articleId: string;
  /** null : article sans variation. */
  variationId: string | null;
  nom: string;
  prix: number;
  image: string | null;
  libelleVariation: string;
  quantite: number;
  stockMax: number;
  boutiqueId: string;
  boutiqueNom: string;
  /** Décochée : reste au panier mais n'entre pas dans la commande. */
  selectionnee: boolean;
}

export function cleLigne(l: Pick<LignePanier, "articleId" | "variationId">): string {
  return `${l.articleId}::${l.variationId ?? ""}`;
}

interface PanierState {
  lignes: LignePanier[];
  /** Ajoute ou cumule ; la quantité est bornée au stock connu. Renvoie la quantité finale. */
  ajouter: (ligne: Omit<LignePanier, "selectionnee">) => number;
  changerQuantite: (cle: string, quantite: number) => void;
  retirer: (cle: string) => void;
  retirerPlusieurs: (cles: string[]) => void;
  basculerSelection: (cle: string) => void;
  remplacer: (lignes: LignePanier[]) => void;
}

const borne = (q: number, max: number) => Math.max(1, Math.min(q, Math.max(1, max)));

export const usePanierStore = create<PanierState>()(
  persist(
    (set, get) => ({
      lignes: [],

      ajouter: (nouvelle) => {
        const cle = cleLigne(nouvelle);
        const existante = get().lignes.find((l) => cleLigne(l) === cle);
        const quantite = borne((existante?.quantite ?? 0) + nouvelle.quantite, nouvelle.stockMax);
        const ligne: LignePanier = { ...nouvelle, quantite, selectionnee: true };
        set({
          lignes: existante
            ? get().lignes.map((l) => (cleLigne(l) === cle ? ligne : l))
            : [...get().lignes, ligne],
        });
        return quantite;
      },

      changerQuantite: (cle, quantite) =>
        set({
          lignes: get().lignes.map((l) => (cleLigne(l) === cle ? { ...l, quantite: borne(quantite, l.stockMax) } : l)),
        }),

      retirer: (cle) => set({ lignes: get().lignes.filter((l) => cleLigne(l) !== cle) }),

      retirerPlusieurs: (cles) => {
        const a = new Set(cles);
        set({ lignes: get().lignes.filter((l) => !a.has(cleLigne(l))) });
      },

      basculerSelection: (cle) =>
        set({
          lignes: get().lignes.map((l) => (cleLigne(l) === cle ? { ...l, selectionnee: !l.selectionnee } : l)),
        }),

      remplacer: (lignes) => set({ lignes }),
    }),
    {
      name: "ewg-panier",
      version: 1,
      storage: createJSONStorage(() => localStorage),
    },
  ),
);

export function nombreArticles(lignes: LignePanier[]): number {
  return lignes.reduce((n, l) => n + l.quantite, 0);
}
