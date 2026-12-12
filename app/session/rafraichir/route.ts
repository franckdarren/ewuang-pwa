import { effacerSession, ecrireSession, lireSession, requeteMemeOrigine } from "@/lib/session/serveur";
import { rafraichirJetons } from "@/lib/session/rafraichir";

/**
 * POST /session/rafraichir — fournit un jeton d'accès neuf à partir du cookie.
 *
 * Appelé au démarrage de la PWA (restauration de session) et sur un 401 de
 * l'API. Le refresh token tourne à chaque appel ; le cookie est réécrit.
 *
 * 401 : pas de session ou session révoquée (cookie effacé).
 * 503 : backend injoignable — cookie conservé, la session n'est pas perdue.
 */
export async function POST(req: Request): Promise<Response> {
  if (!requeteMemeOrigine(req)) {
    return Response.json({ error: "Origine refusée" }, { status: 403 });
  }

  const session = await lireSession();
  if (!session) {
    return Response.json({ error: "Aucune session" }, { status: 401 });
  }

  let jetons;
  try {
    jetons = await rafraichirJetons(session.refreshToken);
  } catch (err) {
    console.error("[session] rafraîchissement : refresh-token indisponible", err);
    return Response.json({ error: "Service momentanément indisponible." }, { status: 503 });
  }

  if (!jetons) {
    await effacerSession();
    return Response.json({ error: "Session expirée. Reconnectez-vous." }, { status: 401 });
  }

  await ecrireSession({ ...session, refreshToken: jetons.refreshToken });

  return Response.json(
    {
      access_token: jetons.accessToken,
      expires_in: jetons.expiresIn,
      user_id: session.userId,
      role: session.role,
      boutique_id: session.boutiqueId,
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
