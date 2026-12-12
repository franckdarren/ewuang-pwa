import "server-only";
import { cookies } from "next/headers";

/**
 * Session de la PWA, côté serveur.
 *
 * Le jeton d'accès ne vit qu'en mémoire dans le navigateur. Le refresh token,
 * lui, est gardé dans un cookie `HttpOnly` : un script injecté (XSS) ne peut
 * donc pas le lire pour ouvrir une session durable ailleurs.
 *
 * La connexion elle-même part du navigateur vers `ewuang.ga/api/auth/signin`,
 * pas d'ici : le rate-limit de `signin` est indexé par IP cliente, et relayer la
 * connexion depuis ce serveur mettrait tous les utilisateurs derrière une seule
 * IP — dix échecs suffiraient à bloquer tout le monde.
 */

export const NOM_COOKIE = "ewg_session";
/** 60 jours, prolongés à chaque rafraîchissement. */
const DUREE_COOKIE_S = 60 * 24 * 60 * 60;

export type Role = "Client" | "Boutique" | "Livreur" | "Administrateur";

/** Contenu du cookie. Les identifiants ne servent qu'à l'affichage : l'API revérifie tout. */
export interface DonneesSession {
  refreshToken: string;
  userId: string;
  role: Role;
  boutiqueId: string | null;
}

const ROLES: readonly Role[] = ["Client", "Boutique", "Livreur", "Administrateur"];

function estDonneesSession(v: unknown): v is DonneesSession {
  if (typeof v !== "object" || v === null) return false;
  const o = v as Record<string, unknown>;
  return (
    typeof o.refreshToken === "string" &&
    o.refreshToken.length > 0 &&
    typeof o.userId === "string" &&
    typeof o.role === "string" &&
    (ROLES as readonly string[]).includes(o.role) &&
    (o.boutiqueId === null || typeof o.boutiqueId === "string")
  );
}

export async function lireSession(): Promise<DonneesSession | null> {
  const brut = (await cookies()).get(NOM_COOKIE)?.value;
  if (!brut) return null;
  try {
    const donnees: unknown = JSON.parse(Buffer.from(brut, "base64url").toString("utf8"));
    return estDonneesSession(donnees) ? donnees : null;
  } catch {
    // Cookie illisible (ancien format, altéré) : traité comme absent.
    return null;
  }
}

export async function ecrireSession(donnees: DonneesSession): Promise<void> {
  (await cookies()).set(NOM_COOKIE, Buffer.from(JSON.stringify(donnees), "utf8").toString("base64url"), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    // Strict : le cookie ne sert qu'aux appels de la PWA à elle-même.
    sameSite: "strict",
    path: "/session",
    maxAge: DUREE_COOKIE_S,
  });
}

export async function effacerSession(): Promise<void> {
  (await cookies()).set(NOM_COOKIE, "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/session",
    maxAge: 0,
  });
}

/**
 * Refuse les appels venus d'une autre origine (CSRF). `Sec-Fetch-Site` est
 * envoyé par tous les navigateurs ciblés (Safari 16.4+) ; à défaut, on compare
 * l'en-tête `Origin` à l'hôte servi.
 */
export function requeteMemeOrigine(req: Request): boolean {
  const site = req.headers.get("sec-fetch-site");
  if (site) return site === "same-origin";
  const origine = req.headers.get("origin");
  if (!origine) return false;
  const hote = req.headers.get("x-forwarded-host") ?? req.headers.get("host");
  try {
    return new URL(origine).host === hote;
  } catch {
    return false;
  }
}
