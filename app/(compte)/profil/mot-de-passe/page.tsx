import type { Metadata } from "next";
import { EnTeteTache } from "@/components/coquille/EnTeteTache";
import { PageProtegee } from "@/components/session/PageProtegee";
import { FormulaireMotDePasse } from "./FormulaireMotDePasse";

export const metadata: Metadata = { title: "Mot de passe", robots: { index: false } };

export default function PageMotDePasse() {
  return (
    <>
      <EnTeteTache titre="Changer de mot de passe" retour="/profil" />
      <PageProtegee suite="/profil/mot-de-passe">
        <FormulaireMotDePasse />
      </PageProtegee>
    </>
  );
}
