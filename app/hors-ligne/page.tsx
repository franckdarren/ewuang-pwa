import type { Metadata } from "next";

export const metadata: Metadata = { title: "Hors ligne" };

/** Servie par le service worker quand une page n'est ni joignable ni en cache. */
export default function PageHorsLigne() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-4 px-6 text-center">
      <svg width="56" height="56" viewBox="0 0 24 24" fill="none" stroke="#183356" strokeWidth="1.5" aria-hidden>
        <path d="M2 8.8a15 15 0 0120 0M5 12.5a10 10 0 0114 0M8.5 16a5 5 0 017 0" />
        <circle cx="12" cy="19.5" r="1" fill="#183356" />
        <path d="M3 3l18 18" />
      </svg>
      <h1 className="text-xl font-bold text-primaire">Pas de connexion</h1>
      <p className="max-w-xs text-sm text-texte-secondaire">
        Cette page n&apos;est pas disponible hors ligne. Vérifiez votre réseau, puis réessayez.
      </p>
      {/* Lien plein voulu : <Link> ferait une navigation client sur la page
          hors ligne elle-même ; le rechargement complet repasse par le réseau. */}
      {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
      <a href="/" className="mt-2 rounded-xl bg-primaire px-5 py-3 font-semibold text-white">
        Réessayer
      </a>
    </main>
  );
}
