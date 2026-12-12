import type { ReactNode } from "react";

/**
 * Écrans du compte (commandes, réclamations, notifications, messages…) : hors
 * de la coquille à onglets, comme les sous-pages d'ewg. Chaque page porte son
 * en-tête avec retour vers le profil.
 */
export default function LayoutCompte({ children }: { children: ReactNode }) {
  return <div className="flex min-h-dvh flex-col bg-surface">{children}</div>;
}
