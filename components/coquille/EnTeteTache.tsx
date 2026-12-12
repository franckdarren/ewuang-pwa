import type { ReactNode } from "react";
import { LienRetour } from "@/components/animations/Glissement";
import { Icone } from "@/components/ui/Icone";

type Props = { titre: string; retour: string; libelleRetour?: string; actions?: ReactNode; sousTitre?: string; avant?: ReactNode };

/**
 * `EwuangAppBar` d'ewg, la barre des sous-pages (panier, commandes, favoris,
 * messages, recherche, paiement…) : fond bleu primaire, dégradé diagonal
 * primaire → primaire 90 % → turquoise 10 %, flèche de retour et titre blancs
 * (20/700), 56 px. Le retour joue le glissement inverse.
 */
export function EnTeteTache({ titre, retour, libelleRetour = "Retour", actions, sousTitre, avant }: Props) {
  return (
    <header
      className="sticky top-0 z-40 bg-primaire text-white"
      style={{
        paddingTop: "env(safe-area-inset-top)",
        backgroundImage: "linear-gradient(to bottom right, #183356, rgb(24 51 86 / 0.9), rgb(131 203 204 / 0.1))",
      }}
    >
      <div className="mx-auto flex h-14 max-w-3xl items-center gap-1 px-1">
        <LienRetour href={retour} aria-label={libelleRetour} className="flex h-12 w-12 items-center justify-center rounded-full hover:bg-white/10">
          <Icone nom="arrow_back_rounded" taille={24} />
        </LienRetour>
        {avant}
        <div className="min-w-0 flex-1 pl-1">
          <h1 className="titre-page truncate">{titre}</h1>
          {sousTitre && <p className="truncate text-ewg-sm font-medium text-white/75">{sousTitre}</p>}
        </div>
        {actions}
      </div>
    </header>
  );
}
