import type { Metadata } from "next";
import { EnTeteTache } from "@/components/coquille/EnTeteTache";
import { PageProtegee } from "@/components/session/PageProtegee";
import { ListeFavoris } from "./ListeFavoris";

export const metadata: Metadata = { title: "Mes favoris", robots: { index: false } };

export default function PageFavoris() {
  return (
    <>
      <EnTeteTache titre="Mes favoris" retour="/profil" />
      <PageProtegee suite="/favoris">
        <ListeFavoris />
      </PageProtegee>
    </>
  );
}
