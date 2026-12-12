import type { ReactNode } from "react";

/** Contenu d'un onglet : marges latérales de page d'ewg (16 px), largeur bornée. */
export function ContenuOnglet({ children }: { children: ReactNode }) {
  return <main className="mx-auto w-full max-w-3xl flex-1 px-4 pt-3">{children}</main>;
}

/**
 * Barre d'application du thème d'ewg (`appBarTheme`) pour les onglets sans
 * en-tête à logo (Catégories) : fond blanc, sans ombre, titre 18/700 primaire.
 */
export function BarreTitre({ titre }: { titre: string }) {
  return (
    <header className="sticky top-0 z-40 bg-white" style={{ paddingTop: "env(safe-area-inset-top)" }}>
      <div className="mx-auto flex h-14 max-w-3xl items-center px-4">
        <h1 className="truncate text-ewg-xl font-bold text-primaire">{titre}</h1>
      </div>
    </header>
  );
}
