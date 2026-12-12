import { API_URL } from "@/lib/config";
import { apiEnvoyer } from "@/lib/apiFetch";

/**
 * Notifications Web Push de la PWA.
 *
 * Contraintes des navigateurs, iOS en tête :
 * - la permission ne peut être demandée qu'après un geste de l'utilisateur
 *   (un toucher sur un bouton), jamais au chargement ;
 * - sur iPhone (iOS 16.4+), uniquement quand la PWA est installée sur l'écran
 *   d'accueil — dans Safari, l'API n'existe tout simplement pas ;
 * - le service worker n'est enregistré qu'en production (EnregistrementSW).
 */

export type EtatPush =
  | "non-supporte" // navigateur sans Web Push
  | "a-installer" // iPhone/iPad dans Safari : installer d'abord
  | "refuse" // l'utilisateur a bloqué les notifications
  | "inactif" // possible, pas encore activé
  | "actif"; // abonné sur cet appareil

function estIosNonInstalle(): boolean {
  const ua = navigator.userAgent;
  const ios = /iPhone|iPad|iPod/.test(ua) || (ua.includes("Macintosh") && navigator.maxTouchPoints > 1);
  const installe =
    window.matchMedia("(display-mode: standalone)").matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true;
  return ios && !installe;
}

function supporte(): boolean {
  return "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
}

export async function lireEtatPush(): Promise<EtatPush> {
  if (!supporte()) return estIosNonInstalle() ? "a-installer" : "non-supporte";
  if (Notification.permission === "denied") return "refuse";
  const enregistrement = await navigator.serviceWorker.getRegistration();
  const abonnement = await enregistrement?.pushManager.getSubscription();
  return abonnement && Notification.permission === "granted" ? "actif" : "inactif";
}

/** Clé VAPID publique, servie par l'API (source unique). `null` : push non configuré côté serveur. */
async function clePublique(): Promise<string | null> {
  const res = await fetch(`${API_URL}/notifications/web-push`);
  if (!res.ok) return null;
  const o = (await res.json()) as { cle_publique?: unknown };
  return typeof o.cle_publique === "string" && o.cle_publique ? o.cle_publique : null;
}

function base64UrlVersOctets(base64: string): Uint8Array<ArrayBuffer> {
  const complement = "=".repeat((4 - (base64.length % 4)) % 4);
  const brut = atob((base64 + complement).replace(/-/g, "+").replace(/_/g, "/"));
  const octets = new Uint8Array(new ArrayBuffer(brut.length));
  for (let i = 0; i < brut.length; i++) octets[i] = brut.charCodeAt(i);
  return octets;
}

/** Transmet l'abonnement au serveur (idempotent : réattribue l'endpoint au compte courant). */
async function enregistrer(abonnement: PushSubscription): Promise<string | null> {
  const json = abonnement.toJSON();
  const r = await apiEnvoyer(
    "/notifications/web-push",
    "POST",
    { endpoint: json.endpoint, keys: json.keys },
    "Impossible d'activer les notifications.",
  );
  return r.ok ? null : r.message;
}

/**
 * Active les notifications. À appeler **dans le gestionnaire d'un clic**.
 * Renvoie un message d'erreur à afficher, ou null en cas de succès.
 */
export async function activerPush(): Promise<string | null> {
  if (!supporte()) return "Votre navigateur ne permet pas les notifications.";
  const permission = await Notification.requestPermission();
  if (permission !== "granted") {
    return "Notifications refusées. Vous pouvez les autoriser dans les réglages de l'appareil.";
  }
  const cle = await clePublique().catch(() => null);
  if (!cle) return "Les notifications ne sont pas encore disponibles. Réessayez plus tard.";
  try {
    const enregistrement = await navigator.serviceWorker.ready;
    const abonnement =
      (await enregistrement.pushManager.getSubscription()) ??
      (await enregistrement.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: base64UrlVersOctets(cle) }));
    return await enregistrer(abonnement);
  } catch {
    return "L'activation a échoué. Réessayez.";
  }
}

/**
 * Au démarrage d'une session : si cet appareil est déjà abonné, renvoie
 * l'abonnement au serveur. Rattache l'appareil au compte connecté (navigateur
 * partagé) et recrée la ligne si elle a été purgée. Silencieux.
 */
export async function resynchroniserPush(): Promise<void> {
  if (!supporte() || Notification.permission !== "granted") return;
  try {
    const enregistrement = await navigator.serviceWorker.getRegistration();
    const abonnement = await enregistrement?.pushManager.getSubscription();
    if (abonnement) await enregistrer(abonnement);
  } catch {
    // Réessayé au prochain démarrage.
  }
}

/**
 * À la déconnexion, avant d'effacer le jeton : le compte suivant sur cet
 * appareil ne doit pas recevoir les notifications du précédent.
 */
export async function desactiverPush(): Promise<void> {
  if (!supporte()) return;
  try {
    const enregistrement = await navigator.serviceWorker.getRegistration();
    const abonnement = await enregistrement?.pushManager.getSubscription();
    if (!abonnement) return;
    await apiEnvoyer("/notifications/web-push", "DELETE", { endpoint: abonnement.endpoint });
    await abonnement.unsubscribe();
  } catch {
    // Au pire, l'abonnement est réattribué au prochain compte qui se connecte.
  }
}
