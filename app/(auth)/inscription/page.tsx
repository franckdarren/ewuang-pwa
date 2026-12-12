import type { Metadata } from "next";
import { BoutonRetourAuth, TitreAuth } from "@/components/auth/TitreAuth";
import { FormulaireInscription } from "./FormulaireInscription";

export const metadata: Metadata = { title: "Créer un compte" };

/** `RegisterScreen` d'ewg : bouton retour rond, titre « Créer votre / compte ». */
export default function PageInscription() {
  return (
    <>
      <div className="h-5" />
      <BoutonRetourAuth href="/login" />
      <div className="mt-6">
        <TitreAuth ligne1="Créer votre" ligne2="compte" accroche="Rejoignez la communauté Ewuang dès maintenant." />
      </div>
      <div className="mt-8">
        <FormulaireInscription />
      </div>
    </>
  );
}
