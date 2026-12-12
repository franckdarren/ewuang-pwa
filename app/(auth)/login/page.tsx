import type { Metadata } from "next";
import { FormulaireConnexion } from "./FormulaireConnexion";

export const metadata: Metadata = { title: "Connexion" };

export default function PageConnexion() {
  return (
    <>
      <h1 className="text-2xl font-bold text-primaire">Bon retour</h1>
      <p className="mt-1 text-sm text-texte-secondaire">Connectez-vous pour retrouver votre panier et vos commandes.</p>
      <FormulaireConnexion />
    </>
  );
}
