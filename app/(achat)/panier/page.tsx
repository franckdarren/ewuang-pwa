import type { Metadata } from "next";
import { EnTeteTache } from "@/components/coquille/EnTeteTache";
import { ContenuPanier } from "./ContenuPanier";

export const metadata: Metadata = { title: "Panier", robots: { index: false } };

export default function PagePanier() {
  return (
    <>
      <EnTeteTache titre="Mon panier" retour="/" libelleRetour="Continuer mes achats" />
      <ContenuPanier />
    </>
  );
}
