import type { ReactNode } from "react";

/**
 * Parcours d'achat (panier, commande, paiement) : hors de la coquille à onglets,
 * comme dans ewg — l'écran entier est consacré à la tâche. Chaque page porte
 * son propre en-tête avec retour.
 */
export default function LayoutAchat({ children }: { children: ReactNode }) {
  return <div className="flex min-h-dvh flex-col bg-surface">{children}</div>;
}
