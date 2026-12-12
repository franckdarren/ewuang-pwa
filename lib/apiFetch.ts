import { API_URL } from "@/lib/config";
import { useAuthStore } from "@/stores/authStore";

/**
 * Appel authentifié à l'API d'ewuang-web, sur le modèle de
 * `ewuang-web/app/lib/apiFetch.ts` : Bearer injecté depuis le store, puis sur
 * un 401 un seul rafraîchissement (dédupliqué) et un seul rejeu.
 *
 * `chemin` est relatif à l'API : `apiFetch("/panier/get")`.
 */

function avecJeton(init: RequestInit | undefined, token: string | null): RequestInit {
  const headers = new Headers(init?.headers);
  if (token) headers.set("Authorization", `Bearer ${token}`);
  return { ...init, headers };
}

export async function apiFetch(chemin: string, init?: RequestInit): Promise<Response> {
  const url = `${API_URL}${chemin.startsWith("/") ? chemin : `/${chemin}`}`;
  const token = useAuthStore.getState().token;

  const res = await fetch(url, avecJeton(init, token));
  if (res.status !== 401) return res;

  const neuf = await useAuthStore.getState().rafraichirToken();
  // Session morte : le store est passé à « déconnecté », les écrans protégés
  // renvoient vers /login. On rend le 401 d'origine.
  if (!neuf) return res;

  return fetch(url, avecJeton(init, neuf));
}

export type ResultatEnvoi = { ok: true; donnees: unknown } | { ok: false; message: string };

/** Écriture JSON authentifiée (POST/PATCH/DELETE) avec message d'erreur prêt à afficher. */
export async function apiEnvoyer(
  chemin: string,
  methode: "POST" | "PATCH" | "PUT" | "DELETE",
  corps?: unknown,
  messageDefaut = "L'opération a échoué. Réessayez.",
): Promise<ResultatEnvoi> {
  let res: Response;
  try {
    res = await apiFetch(chemin, {
      method: methode,
      headers: corps === undefined ? undefined : { "Content-Type": "application/json" },
      body: corps === undefined ? undefined : JSON.stringify(corps),
    });
  } catch {
    return { ok: false, message: "Connexion au serveur impossible. Vérifiez votre réseau et réessayez." };
  }
  if (res.status === 401) return { ok: false, message: "Votre session a expiré. Reconnectez-vous." };
  if (!res.ok) return { ok: false, message: await messageErreur(res, messageDefaut) };
  return { ok: true, donnees: await res.json().catch(() => null) };
}

/** Extrait le message d'erreur d'une réponse de l'API (`error` ou `errors[]`). */
export async function messageErreur(res: Response, defaut: string): Promise<string> {
  try {
    const corps: unknown = await res.json();
    if (typeof corps !== "object" || corps === null) return defaut;
    const o = corps as Record<string, unknown>;
    if (typeof o.error === "string") return o.error;
    if (Array.isArray(o.errors)) {
      const premier: unknown = o.errors[0];
      if (typeof premier === "object" && premier !== null) {
        const m = (premier as Record<string, unknown>).message;
        if (typeof m === "string") return m;
      }
    }
    return defaut;
  } catch {
    return defaut;
  }
}
