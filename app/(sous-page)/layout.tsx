import type { ReactNode } from "react";

/**
 * Sous-pages client d'ewg (`ClientSubPageShell`) : hors de la coquille à
 * onglets — ni barre du bas ni en-tête de coquille — sur le fond
 * `AppBackground` (posé par le `body`). Chaque page porte sa propre barre
 * d'application (`EnTeteTache`).
 */
export default function LayoutSousPage({ children }: { children: ReactNode }) {
  return <div className="flex min-h-dvh flex-col">{children}</div>;
}
