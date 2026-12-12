import type { Metadata } from "next";
import { EnTeteTache } from "@/components/coquille/EnTeteTache";
import { PageProtegee } from "@/components/session/PageProtegee";
import { SuppressionCompte } from "./SuppressionCompte";

export const metadata: Metadata = { title: "Supprimer mon compte", robots: { index: false } };

export default function PageSupprimerCompte() {
  return (
    <>
      <EnTeteTache titre="Supprimer mon compte" retour="/profil" />
      <PageProtegee suite="/profil/supprimer">
        <SuppressionCompte />
      </PageProtegee>
    </>
  );
}
