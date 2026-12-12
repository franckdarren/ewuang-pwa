"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, type ReactNode } from "react";

type Onglet = { href: string; libelle: string; icone: ReactNode; actif: (p: string) => boolean };

/** Les 4 onglets de la coquille client d'ewg : Accueil, Articles, Catégories, Profil. */
const ONGLETS_CLIENT: Onglet[] = [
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

/** Espace Boutique : tableau de bord, commandes reçues, stocks, le reste. */
const ONGLETS_BOUTIQUE: Onglet[] = [
  {
    href: "/boutique",
    libelle: "Accueil",
    actif: (p) => p === "/boutique",
    icone: <path d="M3 11l9-7 9 7v9a1 1 0 01-1 1h-5v-6H9v6H4a1 1 0 01-1-1z" />,
  },
  {
    href: "/boutique/commandes",
    libelle: "Commandes",
    actif: (p) => p.startsWith("/boutique/commandes"),
    icone: (
      <>
        <path d="M6 3h12l1 4H5z" />
        <path d="M5 7h14v12a2 2 0 01-2 2H7a2 2 0 01-2-2z" />
        <path d="M9 11h6" />
      </>
    ),
  },
  {
    href: "/boutique/stocks",
    libelle: "Stocks",
    actif: (p) => p.startsWith("/boutique/stocks"),
    icone: <path d="M3 7l9-4 9 4-9 4-9-4zM3 7v10l9 4 9-4V7M12 11v10" />,
  },
  {
    href: "/boutique/plus",
    libelle: "Plus",
    // Tout le reste de l'espace : articles, gains, statistiques, avis, membres…
    actif: (p) =>
      p.startsWith("/boutique/") && !p.startsWith("/boutique/commandes") && !p.startsWith("/boutique/stocks"),
    icone: (
      <>
        <circle cx="5" cy="12" r="1.5" />
        <circle cx="12" cy="12" r="1.5" />
        <circle cx="19" cy="12" r="1.5" />
      </>
    ),
  },
];

const ESPACES = { client: ONGLETS_CLIENT, boutique: ONGLETS_BOUTIQUE } as const;
type Espace = keyof typeof ESPACES;

/**
 * Le chemin courant n'est connu qu'à la requête sur les routes dynamiques
 * (`/article/[id]`…) : la barre est prérendue sans onglet actif, puis la
 * version qui lit le chemin la remplace aussitôt.
 */
export function BarreOnglets({ espace = "client" }: { espace?: Espace }) {
  return (
    <Suspense fallback={<Barre chemin="" onglets={ESPACES[espace]} />}>
      <BarreActive onglets={ESPACES[espace]} />
    </Suspense>
  );
}

function BarreActive({ onglets }: { onglets: Onglet[] }) {
  return <Barre chemin={usePathname()} onglets={onglets} />;
}

function Barre({ chemin, onglets }: { chemin: string; onglets: Onglet[] }) {
  return (
    <nav
      aria-label="Navigation principale"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-bordure bg-white/95 backdrop-blur"
      style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
    >
      <ul className="mx-auto grid max-w-3xl grid-cols-4">
        {onglets.map((o) => {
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
