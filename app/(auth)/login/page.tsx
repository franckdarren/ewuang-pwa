import type { Metadata } from "next";
import Link from "next/link";
import { SeparateurOu, TitreAuth } from "@/components/auth/TitreAuth";
import { Icone } from "@/components/ui/Icone";
import { FormulaireConnexion } from "./FormulaireConnexion";

export const metadata: Metadata = { title: "Connexion" };

/** `LoginScreen` d'ewg. */
export default function PageConnexion() {
  return (
    <>
      <div className="h-12.5" />
      <TitreAuth ligne1="Bon retour" ligne2="parmi nous !" accroche="Connectez-vous pour accéder à votre espace." />
      <div className="mt-9">
        <FormulaireConnexion />
      </div>
      <div className="mt-6">
        <SeparateurOu />
      </div>
      <Link
        href="/"
        className="mt-4 flex items-center justify-center gap-2 rounded-xl border border-primaire/25 py-3.5 text-ewg-lg font-semibold text-primaire transition-transform active:scale-[0.97]"
      >
        <Icone nom="storefront_outlined" taille={22} />
        Continuer en tant qu&apos;invité
      </Link>
    </>
  );
}
