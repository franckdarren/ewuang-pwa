import type { Metadata } from "next";
import { EnTeteTache } from "@/components/coquille/EnTeteTache";
import { PageProtegee } from "@/components/session/PageProtegee";
import { ListeRemboursements } from "./ListeRemboursements";

export const metadata: Metadata = { title: "Mes remboursements", robots: { index: false } };

export default function PageRemboursements() {
  return (
    <>
      <EnTeteTache titre="Mes remboursements" retour="/profil" />
      <PageProtegee suite="/remboursements">
        <ListeRemboursements />
      </PageProtegee>
    </>
  );
}
