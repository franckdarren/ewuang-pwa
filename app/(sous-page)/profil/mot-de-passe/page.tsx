import type { Metadata } from "next";
import { PageProtegee } from "@/components/session/PageProtegee";
import { FormulaireMotDePasse } from "./FormulaireMotDePasse";

export const metadata: Metadata = { title: "Changer le mot de passe", robots: { index: false } };

/** `ChangePasswordScreen` d'ewg : plein écran sans barre, bouton retour carré en haut à gauche. */
export default function PageMotDePasse() {
  return (
    <PageProtegee suite="/profil/mot-de-passe">
      <FormulaireMotDePasse />
    </PageProtegee>
  );
}
