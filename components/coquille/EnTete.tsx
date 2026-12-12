import Image from "next/image";
import Link from "next/link";
import { BadgePanier } from "./BadgePanier";

/**
 * En-tête de la coquille : logo, recherche, panier. La recherche est un simple
 * formulaire GET vers /recherche — fonctionne sans JavaScript.
 */
export function EnTete() {
  return (
    <header
      className="sticky top-0 z-40 bg-primaire text-white"
      style={{ paddingTop: "env(safe-area-inset-top)" }}
    >
      <div className="mx-auto flex max-w-3xl items-center gap-3 px-4 py-3">
        <Link href="/" aria-label="Ewuang, accueil" className="shrink-0">
          <Image src="/logo.png" alt="" width={36} height={32} className="h-8 w-auto" priority />
        </Link>
        <form action="/recherche" role="search" className="relative flex-1">
          <label htmlFor="recherche-globale" className="sr-only">
            Rechercher un article
          </label>
          <input
            id="recherche-globale"
            name="q"
            type="search"
            enterKeyHint="search"
            placeholder="Rechercher un article"
            className="h-10 w-full rounded-full bg-white/95 pl-10 pr-4 text-base text-texte placeholder:text-texte-secondaire/70 focus:outline-none focus:ring-2 focus:ring-secondaire"
          />
          <svg
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-texte-secondaire"
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            aria-hidden
          >
            <circle cx="11" cy="11" r="7" />
            <path d="M20 20l-3.5-3.5" />
          </svg>
        </form>
        <BadgePanier />
      </div>
    </header>
  );
}
