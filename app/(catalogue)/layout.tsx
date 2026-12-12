import type { ReactNode } from "react";
import { BarreOnglets } from "@/components/coquille/BarreOnglets";
import { EnTete } from "@/components/coquille/EnTete";

/** Coquille client : en-tête (recherche, panier) + 4 onglets, comme ewg. */
export default function LayoutCatalogue({ children }: { children: ReactNode }) {
  return (
    <>
      <EnTete />
      <main
        className="mx-auto w-full max-w-3xl flex-1 px-4 pt-4"
        // Dégage la barre d'onglets fixe (4 rem) et la barre d'accueil iOS.
        style={{ paddingBottom: "calc(env(safe-area-inset-bottom) + 5.5rem)" }}
      >
        {children}
      </main>
      <BarreOnglets />
    </>
  );
}
