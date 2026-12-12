import type { ReactNode } from "react";
import { Glissement } from "@/components/animations/Glissement";

/**
 * Un template est recréé à chaque navigation (contrairement au layout) : c'est
 * ce qui permet au glissement de jouer aussi d'une sous-page à l'autre
 * (panier → commande → paiement), comme une pile de pages ewg.
 */
export default function TemplateSousPage({ children }: { children: ReactNode }) {
  return (
    <Glissement>
      <div className="flex min-h-dvh flex-col">{children}</div>
    </Glissement>
  );
}
