import type { Metadata } from "next";
import { FormulaireInscription } from "./FormulaireInscription";

export const metadata: Metadata = { title: "Créer un compte" };

export default function PageInscription() {
  return (
    <>
      <h1 className="text-2xl font-bold text-primaire">Créer un compte</h1>
      <p className="mt-1 text-sm text-texte-secondaire">Achetez, ou ouvrez votre boutique sur Ewuang.</p>
      <FormulaireInscription />
    </>
  );
}
