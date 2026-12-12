import type { Metadata } from "next";
import { EnTeteTache } from "@/components/coquille/EnTeteTache";
import { FormulaireCommande } from "./FormulaireCommande";

export const metadata: Metadata = { title: "Commande", robots: { index: false } };

export default function PageCommande() {
  return (
    <>
      <EnTeteTache titre="Finaliser la commande" retour="/panier" libelleRetour="Retour au panier" />
      <FormulaireCommande />
    </>
  );
}
