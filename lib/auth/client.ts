import { API_URL, VERSION_DOCUMENTS } from "@/lib/config";
import { messageErreur } from "@/lib/apiFetch";
import { profilDepuisUsers, type Profil, type RolePwa } from "@/stores/authStore";

/**
 * Appels d'authentification, émis **depuis le navigateur** vers ewuang-web
 * (CORS) : le rate-limit de `signin` compte par IP cliente.
 */

export type ResultatConnexion =
  | { ok: true; refreshToken: string; profil: Profil }
  | { ok: false; message: string };

const MESSAGE_RESEAU = "Connexion au serveur impossible. Vérifiez votre réseau et réessayez.";

function lireObjet(v: unknown): Record<string, unknown> {
  return typeof v === "object" && v !== null ? (v as Record<string, unknown>) : {};
}

export async function seConnecter(email: string, motDePasse: string): Promise<ResultatConnexion> {
  let res: Response;
  try {
    res = await fetch(`${API_URL}/auth/signin`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: email.trim(), password: motDePasse }),
    });
  } catch {
    return { ok: false, message: MESSAGE_RESEAU };
  }
  if (!res.ok) {
    return { ok: false, message: await messageErreur(res, "Connexion impossible. Réessayez.") };
  }

  const corps = lireObjet(await res.json());
  const session = lireObjet(lireObjet(corps.auth).session);
  const ligne = lireObjet(corps.profile);

  if (ligne.role === "Livreur") {
    return { ok: false, message: "Les comptes livreur se connectent dans l'application Ewuang Livreur." };
  }
  if (ligne.role === "Administrateur") {
    return { ok: false, message: "Les comptes administrateur se connectent sur la console ewuang.ga." };
  }

  const profil = profilDepuisUsers(ligne, null);
  if (typeof session.refresh_token !== "string" || !profil) {
    return { ok: false, message: "Réponse du serveur inattendue. Réessayez." };
  }
  return { ok: true, refreshToken: session.refresh_token, profil };
}

export interface DonneesInscription {
  role: RolePwa;
  /** Nom affiché : celui du client, ou le nom de la boutique. */
  nom: string;
  /** Boutique : nom du responsable. */
  nomResponsable?: string;
  email: string;
  telephone?: string;
  motDePasse: string;
}

export type ResultatInscription =
  | { ok: true; connexion: { refreshToken: string; profil: Profil } | null }
  | { ok: false; message: string };

/**
 * Inscription. Si la confirmation d'e-mail est exigée par Supabase, le serveur
 * ne renvoie pas de session : `connexion` vaut alors `null`.
 */
export async function sInscrire(d: DonneesInscription): Promise<ResultatInscription> {
  let res: Response;
  try {
    res = await fetch(`${API_URL}/auth/signup`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: d.email.trim(),
        password: d.motDePasse,
        name: d.nom.trim(),
        role: d.role,
        phone: d.telephone?.trim() || undefined,
        owner_name: d.nomResponsable?.trim() || undefined,
        // Preuve du consentement : refusée par le serveur si absente.
        cgu_version: VERSION_DOCUMENTS,
      }),
    });
  } catch {
    return { ok: false, message: MESSAGE_RESEAU };
  }
  if (!res.ok) {
    return { ok: false, message: await messageErreur(res, "Inscription impossible. Réessayez.") };
  }

  const corps = lireObjet(await res.json());
  const session = lireObjet(corps.session);
  const profil = profilDepuisUsers(corps.user, null);
  if (typeof session.refresh_token !== "string" || !profil) {
    return { ok: true, connexion: null };
  }
  // Le propriétaire d'une boutique nouvellement créée est sa propre boutique.
  const boutiqueId = profil.role === "Boutique" ? (profil.boutique_id ?? profil.id) : null;
  return { ok: true, connexion: { refreshToken: session.refresh_token, profil: { ...profil, boutique_id: boutiqueId } } };
}

export async function demanderReinitialisation(email: string): Promise<string | null> {
  let res: Response;
  try {
    res = await fetch(`${API_URL}/auth/forgot-password`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: email.trim() }),
    });
  } catch {
    return MESSAGE_RESEAU;
  }
  return res.ok ? null : messageErreur(res, "Envoi impossible. Réessayez.");
}
