import type { ReactNode } from "react";
import { Glissement } from "@/components/animations/Glissement";
import { BarreOnglets } from "@/components/coquille/BarreOnglets";

/**
 * Coquille client d'ewg (`ClientMainLayout`) : les 4 onglets sur le fond
 * `AppBackground`. Comme dans ewg, chaque onglet pose son propre haut d'écran :
 * en-tête à logo (Accueil, Boutique), barre titrée (Catégories), bandeau
 * dégradé (Profil).
 *
 * Le layout persiste d'un onglet à l'autre (changement instantané) ; il ne
 * glisse que lorsqu'une sous-page s'ouvre par-dessus ou se referme.
 */
export default function LayoutCatalogue({ children }: { children: ReactNode }) {
  return (
    <Glissement>
      <div className="flex min-h-dvh flex-col" style={{ paddingBottom: "calc(env(safe-area-inset-bottom) + 6.5rem)" }}>
        {children}
        <BarreOnglets />
      </div>
    </Glissement>
  );
}
