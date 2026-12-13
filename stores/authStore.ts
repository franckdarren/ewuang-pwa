import { create } from "zustand";
import { API_URL } from "@/lib/config";

/**
 * Session côté navigateur. **Rien n'est persisté** : le jeton d'accès reste en
 * mémoire, le refresh token dans le cookie `HttpOnly` de `/session`. Au
 * rechargement, `restaurer()` redemande un jeton à `/session/rafraichir`.
 */

export type RolePwa = "Client" | "Boutique";

/** Sous-ensemble de la ligne `users` utilisé par l'interface. */
export interface Profil {
  id: string;
  role: RolePwa;
  name: string | null;
  email: string | null;
  phone: string | null;
  image: string | null;
  /** Boutique effective (gérant → boutique du propriétaire). */
  boutique_id: string | null;
  /** Comptes Boutique : logo, label de certification, slug du lien de partage `/b/<slug>`. */
  logo?: string | null;
  certifiee?: boolean;
  slug?: string | null;
  /** Nom du propriétaire ou du gérant (comptes Boutique). */
  proprietaire?: string | null;
}

export type EtatSession = "inconnu" | "connecte" | "deconnecte";

interface AuthState {
  etat: EtatSession;
  token: string | null;
  profil: Profil | null;
  /** Ouvre la session après `/api/auth/signin`. Renvoie un message d'erreur ou null. */
  ouvrir: (refreshToken: string, profil: Profil) => Promise<string | null>;
  restaurer: () => Promise<void>;
  rafraichirToken: () => Promise<string | null>;
  deconnecter: () => Promise<void>;
}

interface ReponseRafraichir {
  access_token: string;
  user_id: string;
  role: RolePwa;
  boutique_id: string | null;
}

let rafraichissementEnCours: Promise<string | null> | null = null;

function texte(v: unknown): string | null {
  return typeof v === "string" ? v : null;
}

/** Construit le profil depuis la ligne `users` renvoyée par l'API. */
export function profilDepuisUsers(ligne: unknown, boutiqueId: string | null): Profil | null {
  if (typeof ligne !== "object" || ligne === null) return null;
  const o = ligne as Record<string, unknown>;
  if (typeof o.id !== "string") return null;
  if (o.role !== "Client" && o.role !== "Boutique") return null;
  return {
    id: o.id,
    role: o.role,
    name: texte(o.name),
    email: texte(o.email),
    phone: texte(o.phone),
    image: texte(o.image),
    boutique_id: texte(o.boutique_id) ?? boutiqueId,
    logo: texte(o.url_logo),
    certifiee: o.is_certified === true,
    slug: texte(o.slug),
    proprietaire: texte(o.owner_name),
  };
}

async function chargerProfil(token: string, userId: string, boutiqueId: string | null): Promise<Profil | null> {
  const res = await fetch(`${API_URL}/users/${encodeURIComponent(userId)}`, {
    headers: { Authorization: `Bearer ${token}` },
    cache: "no-store",
  });
  if (!res.ok) return null;
  return profilDepuisUsers(await res.json(), boutiqueId);
}

export const useAuthStore = create<AuthState>()((set, get) => ({
  etat: "inconnu",
  token: null,
  profil: null,

  ouvrir: async (refreshToken, profil) => {
    const res = await fetch("/session", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        refresh_token: refreshToken,
        user_id: profil.id,
        role: profil.role,
        boutique_id: profil.boutique_id,
      }),
    });
    const corps: unknown = await res.json().catch(() => null);
    const o = (corps ?? {}) as Record<string, unknown>;
    if (!res.ok || typeof o.access_token !== "string") {
      return typeof o.error === "string" ? o.error : "Connexion impossible. Réessayez.";
    }
    set({ etat: "connecte", token: o.access_token, profil });
    return null;
  },

  restaurer: async () => {
    const token = await get().rafraichirToken();
    if (!token) return;
    // `rafraichirToken` a déjà posé le jeton et le rôle ; on complète le profil.
    const base = get().profil;
    if (!base) return;
    const complet = await chargerProfil(token, base.id, base.boutique_id);
    if (complet) set({ profil: complet });
  },

  rafraichirToken: async () => {
    if (rafraichissementEnCours) return rafraichissementEnCours;

    rafraichissementEnCours = (async () => {
      try {
        const res = await fetch("/session/rafraichir", { method: "POST", cache: "no-store" });
        if (res.status === 401) {
          set({ etat: "deconnecte", token: null, profil: null });
          return null;
        }
        if (!res.ok) {
          // 503 / réseau : on garde l'état courant, la session n'est pas perdue.
          if (get().etat === "inconnu") set({ etat: "deconnecte" });
          return null;
        }
        const d = (await res.json()) as ReponseRafraichir;
        const profilCourant = get().profil;
        set({
          etat: "connecte",
          token: d.access_token,
          profil:
            profilCourant && profilCourant.id === d.user_id
              ? profilCourant
              : {
                  id: d.user_id,
                  role: d.role,
                  name: null,
                  email: null,
                  phone: null,
                  image: null,
                  boutique_id: d.boutique_id,
                },
        });
        return d.access_token;
      } catch {
        if (get().etat === "inconnu") set({ etat: "deconnecte" });
        return null;
      } finally {
        rafraichissementEnCours = null;
      }
    })();

    return rafraichissementEnCours;
  },

  deconnecter: async () => {
    // Avant d'effacer le jeton : le retrait de l'abonnement push est un appel
    // authentifié. Import dynamique : `lib/push` dépend d'apiFetch, qui dépend
    // de ce store.
    await import("@/lib/push/client").then((m) => m.desactiverPush()).catch(() => undefined);
    set({ etat: "deconnecte", token: null, profil: null });
    await fetch("/session", { method: "DELETE" }).catch(() => undefined);
  },
}));
