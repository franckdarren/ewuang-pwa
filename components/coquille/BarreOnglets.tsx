"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, type ReactNode } from "react";

/** Les 4 onglets de la coquille client d'ewg : Accueil, Articles, Catégories, Profil. */
const ONGLETS: { href: string; libelle: string; icone: ReactNode; actif: (p: string) => boolean }[] = [
  {
    href: "/",
    libelle: "Accueil",
    actif: (p) => p === "/",
    icone: <path d="M3 11l9-7 9 7v9a1 1 0 01-1 1h-5v-6H9v6H4a1 1 0 01-1-1z" />,
  },
  {
    href: "/articles",
    libelle: "Articles",
    actif: (p) => p.startsWith("/articles") || p.startsWith("/article/") || p.startsWith("/recherche"),
    icone: (
      <>
        <rect x="3" y="3" width="7" height="7" rx="1.5" />
        <rect x="14" y="3" width="7" height="7" rx="1.5" />
        <rect x="3" y="14" width="7" height="7" rx="1.5" />
        <rect x="14" y="14" width="7" height="7" rx="1.5" />
      </>
    ),
  },
  {
    href: "/categories",
    libelle: "Catégories",
    actif: (p) => p.startsWith("/categories"),
    icone: <path d="M4 6h16M4 12h16M4 18h10" />,
  },
  {
    href: "/profil",
    libelle: "Profil",
    actif: (p) => p.startsWith("/profil"),
    icone: (
      <>
        <circle cx="12" cy="8" r="4" />
        <path d="M4 21c0-4 3.6-7 8-7s8 3 8 7" />
      </>
    ),
  },
];

/**
 * Le chemin courant n'est connu qu'à la requête sur les routes dynamiques
 * (`/article/[id]`…) : la barre est prérendue sans onglet actif, puis la
 * version qui lit le chemin la remplace aussitôt.
 */
export function BarreOnglets() {
  return (
    <Suspense fallback={<Barre chemin="" />}>
      <BarreActive />
    </Suspense>
  );
}

function BarreActive() {
  return <Barre chemin={usePathname()} />;
}

function Barre({ chemin }: { chemin: string }) {
  return (
    <nav
      aria-label="Navigation principale"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-bordure bg-white/95 backdrop-blur"
      style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
    >
      <ul className="mx-auto grid max-w-3xl grid-cols-4">
        {ONGLETS.map((o) => {
          const actif = o.actif(chemin);
          return (
            <li key={o.href}>
              <Link
                href={o.href}
                aria-current={actif ? "page" : undefined}
                className={`flex h-16 flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primaire ${
                  actif ? "text-primaire" : "text-texte-secondaire hover:text-primaire"
                }`}
              >
                <svg
                  width="22"
                  height="22"
                  viewBox="0 0 24 24"
                  fill={actif ? "currentColor" : "none"}
                  fillOpacity={actif ? 0.12 : 0}
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinejoin="round"
                  aria-hidden
                >
                  {o.icone}
                </svg>
                {o.libelle}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
