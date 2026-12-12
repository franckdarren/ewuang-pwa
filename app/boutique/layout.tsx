import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { BarreOnglets } from "@/components/coquille/BarreOnglets";

export const metadata: Metadata = { title: { default: "Ma boutique", template: "%s · Ma boutique" }, robots: { index: false } };

/**
 * Coquille de l'espace Boutique : barre d'application blanche du thème d'ewg
 * (`appBarTheme` : fond blanc, titre 18 gras primaire), fond `AppBackground`,
 * pilule de navigation flottante.
 */
export default function LayoutBoutique({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="sticky top-0 z-40 bg-white" style={{ paddingTop: "env(safe-area-inset-top)", viewTransitionName: "en-tete" }}>
        <div className="mx-auto flex h-14 max-w-3xl items-center gap-3 px-4">
          <Link href="/boutique" aria-label="Ma boutique, accueil" className="overflow-hidden rounded-lg">
            <Image src="/logo1.png" alt="" width={36} height={36} className="h-9 w-9" priority />
          </Link>
          <p className="text-ewg-xl font-bold text-primaire">Ma boutique</p>
        </div>
      </header>
      <main
        className="mx-auto w-full max-w-3xl flex-1 px-4 pt-4"
        // Pilule flottante : 80 px + 16 px de marge + zone sûre.
        style={{ paddingBottom: "calc(env(safe-area-inset-bottom) + 7.5rem)" }}
      >
        {children}
      </main>
      <BarreOnglets espace="boutique" />
    </div>
  );
}
