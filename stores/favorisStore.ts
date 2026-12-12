import { create } from "zustand";
import { apiEnvoyer, apiFetch } from "@/lib/apiFetch";
import { lireListe, lireObjet, lireTexte } from "@/lib/catalogue/types";

/**
 * Favoris de l'utilisateur, comme le `FavoriteBloc` d'ewg : l'ensemble des
 * identifiants est chargé une fois, chaque cœur de carte le lit, et un toucher
 * bascule de façon optimiste (rétabli si l'API refuse).
 */

interface FavorisState {
  ids: ReadonlySet<string>;
  charge: boolean;
  charger: () => Promise<void>;
  basculer: (articleId: string) => Promise<void>;
  vider: () => void;
}

let chargementEnCours: Promise<void> | null = null;

export const useFavorisStore = create<FavorisState>()((set, get) => ({
  ids: new Set(),
  charge: false,

  charger: async () => {
    if (get().charge) return;
    chargementEnCours ??= (async () => {
      try {
        const res = await apiFetch("/favorites/list?limit=100", { cache: "no-store" });
        if (!res.ok) return;
        const ids = lireListe(lireObjet(await res.json()).favorites)
          .map((f) => lireTexte(lireObjet(lireObjet(f).article).id))
          .filter((id): id is string => !!id);
        set({ ids: new Set(ids), charge: true });
      } catch {
        // Réessayé au prochain affichage d'une carte.
      } finally {
        chargementEnCours = null;
      }
    })();
    return chargementEnCours;
  },

  basculer: async (articleId) => {
    const avant = get().ids;
    const etaitFavori = avant.has(articleId);
    const apres = new Set(avant);
    if (etaitFavori) apres.delete(articleId);
    else apres.add(articleId);
    set({ ids: apres });
    const r = etaitFavori
      ? await apiEnvoyer(`/favorites/remove/${encodeURIComponent(articleId)}`, "DELETE")
      : await apiEnvoyer("/favorites/add", "POST", { article_id: articleId });
    if (!r.ok) set({ ids: avant });
  },

  vider: () => set({ ids: new Set(), charge: false }),
}));
