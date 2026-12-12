import type { Metadata } from "next";
import { EnTeteTache } from "@/components/coquille/EnTeteTache";
import { PageProtegee } from "@/components/session/PageProtegee";
import { FormulaireProfil } from "./FormulaireProfil";

export const metadata: Metadata = { title: "Modifier mon profil", robots: { index: false } };

export default function PageModifierProfil() {
  return (
    <>
      <EnTeteTache titre="Modifier mon profil" retour="/profil" />
      <PageProtegee suite="/profil/modifier">
        <FormulaireProfil />
      </PageProtegee>
    </>
  );
}
