import type { Metadata } from "next";
import { Suspense, type ReactNode } from "react";
import { BarreOnglets } from "@/components/coquille/BarreOnglets";
import { EnTeteBoutique } from "@/components/coquille/EnTeteBoutique";

export const metadata: Metadata = { title: { default: "Ma boutique", template: "%s · Ma boutique" }, robots: { index: false } };

/**
 * Coquille de l'espace Boutique (`BoutiqueHomePage` d'ewg) : barre bleue
 * dégradée (menu ou retour, titre, cloche), tiroir de navigation, fond
 * `AppBackground`, pilule d'onglets flottante sur les trois onglets seulement.
 */
export default function LayoutBoutique({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col">
      <Suspense fallback={<BarreAttente />}>
        <EnTeteBoutique />
      </Suspense>
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 pb-6 pt-4">{children}</main>
      <BarreOnglets espace="boutique" />
    </div>
  );
}

/** Même hauteur et même dégradé, le temps de lire le chemin. */
function BarreAttente() {
  return (
    <div
      className="sticky top-0 z-40 bg-primaire"
      style={{
        paddingTop: "env(safe-area-inset-top)",
        backgroundImage: "linear-gradient(to bottom right, #183356, rgb(24 51 86 / 0.9), rgb(131 203 204 / 0.1))",
      }}
    >
      <div className="h-14" />
    </div>
  );
}
