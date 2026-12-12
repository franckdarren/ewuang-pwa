import type { Metadata } from "next";
import { FormulaireMotDePasseOublie } from "./FormulaireMotDePasseOublie";

export const metadata: Metadata = { title: "Mot de passe oublié" };

export default function PageMotDePasseOublie() {
  return (
    <>
      <h1 className="text-2xl font-bold text-primaire">Mot de passe oublié</h1>
      <p className="mt-1 text-sm text-texte-secondaire">
        Indiquez votre adresse e-mail : nous vous envoyons un lien pour en choisir un nouveau.
      </p>
      <FormulaireMotDePasseOublie />
    </>
  );
}
