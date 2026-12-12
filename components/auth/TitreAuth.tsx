import Link from "next/link";
import type { ReactNode } from "react";
import { Icone } from "@/components/ui/Icone";

/** `AppBackButton` d'ewg : zone 48 px, pastille 44 px #F9FAFB arrondie 14, bord gris clair, flèche 20. */
export function BoutonRetourAuth({ href }: { href: string }) {
  return (
    <Link href={href} aria-label="Retour" className="-m-0.5 flex h-12 w-12 items-center justify-center">
      <span className="flex h-11 w-11 items-center justify-center rounded-[14px] border border-gray-200 bg-[#f9fafb] text-primaire">
        <Icone nom="arrow_back_rounded" taille={20} />
      </span>
    </Link>
  );
}

/**
 * En-tête des écrans d'authentification d'ewg : deux lignes de 32 px extra-
 * grasses, la première en bleu primaire, la seconde en turquoise, puis une
 * phrase d'accroche 14 grise.
 */
export function TitreAuth({ ligne1, ligne2, accroche }: { ligne1: string; ligne2: string; accroche: ReactNode }) {
  return (
    <header>
      <h1 className="text-ewg-display font-extrabold leading-[1.1] tracking-[-1px]">
        <span className="block text-primaire">{ligne1}</span>
        <span className="block text-secondaire">{ligne2}</span>
      </h1>
      <p className="mt-2 text-ewg-base leading-normal text-texte-secondaire">{accroche}</p>
    </header>
  );
}

/** Séparateur « ou » des écrans d'authentification. */
export function SeparateurOu() {
  return (
    <div className="flex items-center gap-4" role="separator">
      <span className="h-px flex-1 bg-gray-200" />
      <span className="text-ewg-md font-medium text-texte-tertiaire">ou</span>
      <span className="h-px flex-1 bg-gray-200" />
    </div>
  );
}
