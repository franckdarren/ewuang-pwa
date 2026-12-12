import { effacerSession, ecrireSession, requeteMemeOrigine, type Role } from "@/lib/session/serveur";
import { rafraichirJetons } from "@/lib/session/rafraichir";

/**
 * POST /session — ouvre la session après une connexion réussie.
 *
 * Le navigateur transmet le refresh token reçu de `/api/auth/signin`. Il est
 * aussitôt échangé contre une paire neuve : le jeton que le script a pu voir est
 * ainsi consommé, et seul le nouveau, jamais exposé au JavaScript, est gardé
 * dans le cookie `HttpOnly`.
 *
 * DELETE /session — déconnexion : efface le cookie.
 */

const ROLES_PWA: readonly Role[] = ["Client", "Boutique"];

interface CorpsOuverture {
  refresh_token: string;
  user_id: string;
  role: Role;
  boutique_id: string | null;
}

function lireCorps(v: unknown): CorpsOuverture | null {
  if (typeof v !== "object" || v === null) return null;
  const o = v as Record<string, unknown>;
  if (typeof o.refresh_token !== "string" || !o.refresh_token) return null;
  if (typeof o.user_id !== "string" || !o.user_id) return null;
  if (typeof o.role !== "string" || !(ROLES_PWA as readonly string[]).includes(o.role)) return null;
  const boutiqueId = typeof o.boutique_id === "string" ? o.boutique_id : null;
  return { refresh_token: o.refresh_token, user_id: o.user_id, role: o.role as Role, boutique_id: boutiqueId };
}

export async function POST(req: Request): Promise<Response> {
  if (!requeteMemeOrigine(req)) {
    return Response.json({ error: "Origine refusée" }, { status: 403 });
  }

  let corps: CorpsOuverture | null;
  try {
    corps = lireCorps(await req.json());
  } catch {
    corps = null;
  }
  if (!corps) {
    return Response.json({ error: "Requête invalide" }, { status: 400 });
  }

  let jetons;
  try {
    jetons = await rafraichirJetons(corps.refresh_token);
  } catch (err) {
    console.error("[session] ouverture : refresh-token indisponible", err);
    return Response.json({ error: "Service momentanément indisponible. Réessayez." }, { status: 503 });
  }
  if (!jetons) {
    return Response.json({ error: "Session invalide. Reconnectez-vous." }, { status: 401 });
  }

  await ecrireSession({
    refreshToken: jetons.refreshToken,
    userId: corps.user_id,
    role: corps.role,
    boutiqueId: corps.boutique_id,
  });

  return Response.json(
    { access_token: jetons.accessToken, expires_in: jetons.expiresIn },
    { headers: { "Cache-Control": "no-store" } },
  );
}

export async function DELETE(req: Request): Promise<Response> {
  if (!requeteMemeOrigine(req)) {
    return Response.json({ error: "Origine refusée" }, { status: 403 });
  }
  await effacerSession();
  return new Response(null, { status: 204 });
}
