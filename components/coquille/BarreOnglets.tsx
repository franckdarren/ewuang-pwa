"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense } from "react";
import { Icone, type NomIcone } from "@/components/ui/Icone";
import { useEstHydrate } from "@/lib/useEstHydrate";
import { ONGLETS_PRINCIPAUX_BOUTIQUE } from "./ongletsBoutique";
import { nombreArticles, usePanierStore } from "@/stores/panierStore";

/**
 * Barres d'onglets d'ewg, à l'identique :
 * - client (`ClientMainLayout._buildBarre`) : barre blanche, ombre vers le
 *   haut, onglet actif en dégradé turquoise bordé, icône turquoise foncé,
 *   compteur du panier sur « Boutique » qui rebondit (`_RebondBadge`) ;
 * - boutique (`ModernBottomNavigation`) : pilule bleu marine flottante, onglet
 *   actif teinté, icône dans une pastille translucide qui grossit avec un
 *   rebond élastique.
 * Changement d'onglet instantané, comme la coquille ewg.
 */

type Onglet = { href: string; libelle: string; icone: NomIcone; iconeActive: NomIcone; actif: (p: string) => boolean; panier?: boolean };

const ONGLETS_CLIENT: Onglet[] = [
  { href: "/", libelle: "Accueil", icone: "home_outlined", iconeActive: "home_rounded", actif: (p) => p === "/" },
  {
    href: "/articles",
    libelle: "Boutique",
    icone: "shopping_bag_outlined",
    iconeActive: "shopping_bag_rounded",
    actif: (p) => p.startsWith("/articles") || p.startsWith("/article/") || p.startsWith("/recherche"),
    panier: true,
  },
  { href: "/categories", libelle: "Catégories", icone: "apps_outlined", iconeActive: "apps_rounded", actif: (p) => p.startsWith("/categories") },
  { href: "/profil", libelle: "Profil", icone: "account_circle_outlined", iconeActive: "account_circle_rounded", actif: (p) => p.startsWith("/profil") },
];

const ONGLETS_BOUTIQUE: Onglet[] = [
  { href: "/boutique", libelle: "Accueil", icone: "home_outlined", iconeActive: "home", actif: (p) => p === "/boutique" },
  {
    href: "/boutique/commandes",
    libelle: "Commandes",
    icone: "receipt_long_outlined",
    iconeActive: "receipt_long",
    actif: (p) => p.startsWith("/boutique/commandes"),
  },
  {
    // `ShopPage` d'ewg : la vitrine de la boutique, ici « Mes articles ».
    href: "/boutique/articles",
    libelle: "Boutique",
    icone: "store_outlined",
    iconeActive: "store",
    actif: (p) => p === "/boutique/articles",
  },
];

type Espace = "client" | "boutique";

export function BarreOnglets({ espace = "client" }: { espace?: Espace }) {
  const Barre = espace === "client" ? BarreClient : BarreBoutique;
  return (
    <Suspense fallback={<Barre chemin="" />}>
      <BarreActive espace={espace} />
    </Suspense>
  );
}

function BarreActive({ espace }: { espace: Espace }) {
  const chemin = usePathname();
  return espace === "client" ? <BarreClient chemin={chemin} /> : <BarreBoutique chemin={chemin} />;
}

/* ── Client ──────────────────────────────────────────────────────────────── */

function BarreClient({ chemin }: { chemin: string }) {
  const hydrate = useEstHydrate();
  const articles = usePanierStore((s) => nombreArticles(s.lignes));
  return (
    <nav
      aria-label="Navigation principale"
      className="fixed inset-x-0 bottom-0 z-40 bg-white shadow-[0_-8px_25px_rgb(24_51_86/0.15)]"
      style={{ paddingBottom: "env(safe-area-inset-bottom)", viewTransitionName: "barre-onglets" }}
    >
      <ul className="mx-auto flex min-h-[65px] max-w-3xl px-1 py-2">
        {ONGLETS_CLIENT.map((o) => {
          const actif = o.actif(chemin);
          const compte = o.panier && hydrate ? articles : 0;
          return (
            <li key={o.href} className="flex flex-1 justify-center">
              <Link
                href={o.href}
                aria-current={actif ? "page" : undefined}
                aria-label={compte > 0 ? `${o.libelle}, ${compte} articles` : o.libelle}
                className={`mx-px flex w-full min-w-[60px] max-w-[90px] flex-col items-center justify-center rounded-xl border px-0.5 py-1 ${
                  actif ? "border-secondaire/30 bg-linear-to-b from-secondaire/20 to-secondaire/10" : "border-transparent"
                }`}
              >
                <span className={`relative p-1 ${actif ? "text-secondaire-fonce" : "text-primaire/50"}`}>
                  <Icone nom={actif ? o.iconeActive : o.icone} taille={22} />
                  {compte > 0 && <PastilleRebond nombre={compte} />}
                </span>
                <span className={`mt-0.5 tracking-[0.1px] ${actif ? "text-[10px] font-bold text-secondaire-fonce" : "text-[9px] font-medium text-primaire/50"}`}>
                  {o.libelle}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

/**
 * `_RebondBadge` : la pastille rejoue son rebond (1 → 1,35 → 1) à chaque
 * changement du compteur — la clé suit le nombre, donc l'élément est recréé.
 */
function PastilleRebond({ nombre }: { nombre: number }) {
  return (
    <span
      key={nombre}
      aria-hidden
      className="rebond absolute -right-2 -top-1 flex h-4 min-w-4 items-center justify-center rounded-lg bg-erreur px-0.75 text-ewg-xs font-bold leading-none text-white"
    >
      {nombre > 9 ? "9+" : nombre}
    </span>
  );
}

/* ── Boutique ────────────────────────────────────────────────────────────── */

function BarreBoutique({ chemin }: { chemin: string }) {
  // Comme `BoutiqueHomePage._isSubPage` : pas de barre sur les sous-pages.
  if (!ONGLETS_PRINCIPAUX_BOUTIQUE.includes(chemin)) return null;
  return (
    <>
    {/* Réserve sous le contenu : pilule de 80 px + 16 px de marge + zone sûre. */}
    <div aria-hidden style={{ height: "calc(env(safe-area-inset-bottom) + 7.5rem)" }} />
    <nav
      aria-label="Navigation de la boutique"
      className="fixed inset-x-0 bottom-0 z-40 px-4"
      style={{ paddingBottom: "calc(env(safe-area-inset-bottom) + 16px)", viewTransitionName: "barre-onglets" }}
    >
      <ul className="mx-auto flex h-20 max-w-3xl overflow-hidden rounded-[25px] bg-primaire shadow-[0_10px_20px_rgb(24_51_86/0.3),0_5px_10px_rgb(0_0_0/0.1)]">
        {ONGLETS_BOUTIQUE.map((o) => {
          const actif = o.actif(chemin);
          return (
            <li key={o.href} className="flex-1">
              <Link
                href={o.href}
                aria-current={actif ? "page" : undefined}
                className={`flex h-full flex-col items-center justify-center ${actif ? "bg-secondaire/20" : ""}`}
              >
                <span
                  className={`rounded-2xl border ${actif ? "border-white/20 bg-white/15 p-3" : "border-transparent p-2"} ${actif ? "text-white" : "text-white/60"}`}
                >
                  <span key={actif ? "actif" : "repos"} className={`block ${actif ? "icone-elastique" : ""}`}>
                    <Icone nom={actif ? o.iconeActive : o.icone} taille={actif ? 26 : 24} />
                  </span>
                </span>
                <span className={`mt-1 transition-all duration-200 ${actif ? "text-ewg-sm font-semibold text-white" : "text-ewg-xs font-medium text-white/60"}`}>
                  {o.libelle}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
    </>
  );
}
