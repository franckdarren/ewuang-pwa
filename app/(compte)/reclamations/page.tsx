import type { Metadata } from "next";
import { EnTeteTache } from "@/components/coquille/EnTeteTache";
import { PageProtegee } from "@/components/session/PageProtegee";
import { ListeReclamations } from "./ListeReclamations";

export const metadata: Metadata = { title: "Mes réclamations", robots: { index: false } };

export default function PageReclamations() {
  return (
    <>
      <EnTeteTache titre="Mes réclamations" retour="/profil" />
      <PageProtegee suite="/reclamations">
        <ListeReclamations />
      </PageProtegee>
    </>
  );
}
