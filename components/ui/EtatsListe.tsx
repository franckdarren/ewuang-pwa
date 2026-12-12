import type { ReactNode } from "react";

/** États communs des listes du compte : chargement, erreur (avec réessai), vide. */

export function ListeChargement({ lignes = 3 }: { lignes?: number }) {
  return (
    <div className="space-y-3" aria-busy="true" aria-label="Chargement">
      {Array.from({ length: lignes }, (_, i) => (
        <div key={i} className="h-24 animate-pulse rounded-2xl bg-white ring-1 ring-bordure motion-reduce:animate-none" />
      ))}
    </div>
  );
}

export function ListeErreur({ message, onReessayer }: { message: string; onReessayer: () => void }) {
  return (
    <div role="alert" className="rounded-2xl bg-white p-6 text-center ring-1 ring-bordure">
      <p className="text-sm text-erreur">{message}</p>
      <button
        type="button"
        onClick={onReessayer}
        className="mt-4 rounded-xl bg-primaire px-5 py-2.5 font-semibold text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primaire"
      >
        Réessayer
      </button>
    </div>
  );
}

export function ListeVide({ titre, children }: { titre: string; children?: ReactNode }) {
  return (
    <div className="rounded-2xl bg-white p-8 text-center ring-1 ring-bordure">
      <p className="font-semibold text-primaire">{titre}</p>
      {children && <div className="mt-2 text-sm text-texte-secondaire">{children}</div>}
    </div>
  );
}

export function PastilleStatut({ libelle, classes }: { libelle: string; classes: string }) {
  return <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold ${classes}`}>{libelle}</span>;
}
