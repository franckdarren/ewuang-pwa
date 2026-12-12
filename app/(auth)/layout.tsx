import type { ReactNode } from "react";

/**
 * Écrans d'authentification d'ewg : pas de bandeau, directement sur le fond
 * `AppBackground` (posé par le `body`), marges de page, contenu en colonne.
 */
export default function LayoutAuth({ children }: { children: ReactNode }) {
  return (
    <main
      className="mx-auto flex min-h-dvh w-full max-w-md flex-col px-5"
      style={{ paddingTop: "env(safe-area-inset-top)", paddingBottom: "calc(env(safe-area-inset-bottom) + 32px)" }}
    >
      {children}
    </main>
  );
}
