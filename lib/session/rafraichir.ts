import "server-only";
import { API_URL } from "@/lib/config";

export interface JetonsRafraichis {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
}

/**
 * Échange un refresh token contre une paire neuve via `POST /api/auth/refresh-token`.
 *
 * - `null` : le backend refuse le jeton (révoqué, déjà consommé) — session morte.
 * - exception : panne réseau ou serveur — la session n'est pas forcément morte,
 *   l'appelant ne doit donc pas effacer le cookie.
 */
export async function rafraichirJetons(refreshToken: string): Promise<JetonsRafraichis | null> {
  const res = await fetch(`${API_URL}/auth/refresh-token`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ refresh_token: refreshToken }),
    cache: "no-store",
  });

  if (res.status === 400 || res.status === 401) return null;
  if (!res.ok) throw new Error(`refresh-token a répondu ${res.status}`);

  const corps: unknown = await res.json();
  const o = (typeof corps === "object" && corps !== null ? corps : {}) as Record<string, unknown>;
  if (typeof o.access_token !== "string" || typeof o.refresh_token !== "string") {
    throw new Error("Réponse de refresh-token inattendue");
  }
  return {
    accessToken: o.access_token,
    refreshToken: o.refresh_token,
    expiresIn: typeof o.expires_in === "number" ? o.expires_in : 3600,
  };
}
