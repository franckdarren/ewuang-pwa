/*
 * Service worker de la PWA Ewuang.
 *
 * Règles volontairement courtes :
 * - Seules les requêtes GET de la PWA elle-même sont interceptées. Les appels à
 *   l'API (ewuang.ga/api, autre origine) et à `/session` ne passent JAMAIS par
 *   le cache : panier, commandes et paiements doivent toujours être frais.
 * - `/_next/static/*` : fichiers versionnés par hash → cache d'abord.
 * - Images et icônes : cache, rafraîchi en arrière-plan.
 * - Navigations : réseau d'abord ; hors ligne → dernière version en cache de la
 *   page, sinon la page `/hors-ligne`.
 *
 * Changer VERSION purge les anciens caches à l'activation.
 */

const VERSION = "v1";
const CACHE_STATIQUE = `ewg-statique-${VERSION}`;
const CACHE_PAGES = `ewg-pages-${VERSION}`;
const CACHE_IMAGES = `ewg-images-${VERSION}`;
const PAGE_HORS_LIGNE = "/hors-ligne";
const MAX_IMAGES = 200;

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE_PAGES)
      .then((cache) => cache.addAll([PAGE_HORS_LIGNE, "/icons/Icon-192.png", "/logo.png"]))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  const actuels = [CACHE_STATIQUE, CACHE_PAGES, CACHE_IMAGES];
  event.waitUntil(
    caches
      .keys()
      .then((cles) => Promise.all(cles.filter((c) => !actuels.includes(c)).map((c) => caches.delete(c))))
      .then(() => self.clients.claim()),
  );
});

async function limiterCache(nom, max) {
  const cache = await caches.open(nom);
  const cles = await cache.keys();
  for (let i = 0; i < cles.length - max; i++) await cache.delete(cles[i]);
}

async function cacheDabord(requete) {
  const enCache = await caches.match(requete);
  if (enCache) return enCache;
  const reponse = await fetch(requete);
  if (reponse.ok) (await caches.open(CACHE_STATIQUE)).put(requete, reponse.clone());
  return reponse;
}

async function cachePuisReseau(requete) {
  const cache = await caches.open(CACHE_IMAGES);
  const enCache = await cache.match(requete);
  const reseau = fetch(requete)
    .then((reponse) => {
      if (reponse.ok) {
        cache.put(requete, reponse.clone()).then(() => limiterCache(CACHE_IMAGES, MAX_IMAGES));
      }
      return reponse;
    })
    .catch(() => undefined);
  return enCache ?? (await reseau) ?? Response.error();
}

async function reseauDabord(requete) {
  try {
    const reponse = await fetch(requete);
    if (reponse.ok) (await caches.open(CACHE_PAGES)).put(requete, reponse.clone());
    return reponse;
  } catch {
    return (await caches.match(requete)) ?? (await caches.match(PAGE_HORS_LIGNE)) ?? Response.error();
  }
}

self.addEventListener("fetch", (event) => {
  const requete = event.request;
  if (requete.method !== "GET") return;

  const url = new URL(requete.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith("/session")) return;

  if (requete.mode === "navigate") {
    event.respondWith(reseauDabord(requete));
    return;
  }
  if (url.pathname.startsWith("/_next/static/")) {
    event.respondWith(cacheDabord(requete));
    return;
  }
  if (requete.destination === "image" || url.pathname.startsWith("/icons/")) {
    event.respondWith(cachePuisReseau(requete));
  }
});
