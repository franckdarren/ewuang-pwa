import type { Metadata } from "next";
import { EnTeteTache } from "@/components/coquille/EnTeteTache";
import { PageProtegee } from "@/components/session/PageProtegee";
import { ListeCommandes } from "./ListeCommandes";

export const metadata: Metadata = { title: "Mes commandes", robots: { index: false } };

export default function PageCommandes() {
  return (
    <>
      <EnTeteTache titre="Mes commandes" retour="/profil" />
      <PageProtegee suite="/commandes">
        <ListeCommandes />
      </PageProtegee>
    </>
  );
}
