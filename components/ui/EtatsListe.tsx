import Link from "next/link";
import type { ReactNode } from "react";
import { Icone, type NomIcone } from "@/components/ui/Icone";

/**
 * États communs des listes, au style d'ewg : squelettes à reflet, `EmptyState`
 * (rond turquoise de 88 px, icône, titre 16/700, sous-titre, bouton), erreur
 * avec réessai, pastille de statut (`StatutChip`).
 */

export function ListeChargement({ lignes = 3 }: { lignes?: number }) {
  return (
    <div className="space-y-3" aria-busy="true" aria-label="Chargement">
      {Array.from({ length: lignes }, (_, i) => (
        <div key={i} className="shimmer h-24 rounded-2xl bg-white shadow-carte" />
      ))}
    </div>
  );
}

export function ListeErreur({ message, onReessayer }: { message: string; onReessayer: () => void }) {
  return (
    <div role="alert" className="flex flex-col items-center px-8 py-8 text-center">
      <span className="flex h-22 w-22 items-center justify-center rounded-full bg-erreur/8 text-erreur/70">
        <Icone nom="error_outline_rounded" taille={40} />
      </span>
      <p className="mt-5 text-ewg-lg font-bold text-primaire">Une erreur est survenue</p>
      <p className="mt-2 text-ewg-base leading-normal text-texte-secondaire">{message}</p>
      <button type="button" onClick={onReessayer} className="mt-7 rounded-[14px] bg-primaire px-6 py-3.5 text-ewg-base font-semibold text-white">
        Réessayer
      </button>
    </div>
  );
}

type PropsVide = {
  titre: string;
  icone?: NomIcone;
  children?: ReactNode;
  action?: { libelle: string; href: string };
};

/** `EmptyState` d'ewg. */
export function ListeVide({ titre, icone = "notifications_none_rounded", children, action }: PropsVide) {
  return (
    <div className="fondu-phase flex flex-col items-center px-8 py-8 text-center">
      <span className="flex h-22 w-22 items-center justify-center rounded-full bg-secondaire/8 text-secondaire/70">
        <Icone nom={icone} taille={40} />
      </span>
      <p className="mt-5 text-ewg-lg font-bold text-primaire">{titre}</p>
      {children && <div className="mt-2 whitespace-pre-line text-ewg-base leading-normal text-texte-secondaire">{children}</div>}
      {action && (
        <Link href={action.href} className="mt-7 rounded-[14px] bg-primaire px-6 py-3.5 text-ewg-base font-semibold text-white">
          {action.libelle}
        </Link>
      )}
    </div>
  );
}

/** `StatutChip` d'ewg : pastille teintée arrondie 8, pictogramme 12 optionnel, libellé tronqué. */
export function PastilleStatut({ libelle, classes, icone }: { libelle: string; classes: string; icone?: NomIcone }) {
  return (
    <span className={`inline-flex min-w-0 max-w-full items-center gap-1 rounded-lg px-2 py-0.75 text-ewg-xs font-bold ${classes}`}>
      {icone && <Icone nom={icone} taille={12} className="shrink-0" />}
      <span className="min-w-0 truncate">{libelle}</span>
    </span>
  );
}
