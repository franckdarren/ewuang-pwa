import type { Metadata } from "next";
import { Suspense } from "react";
import { EnTeteTache } from "@/components/coquille/EnTeteTache";
import { PageProtegee } from "@/components/session/PageProtegee";
import { OverlayChargement } from "@/components/ui/OverlayChargement";
import { FormulaireRemboursement } from "./FormulaireRemboursement";

export const metadata: Metadata = { title: "Demande de remboursement", robots: { index: false } };

export default function PageNouveauRemboursement(props: PageProps<"/remboursements/nouveau">) {
  return (
    <Suspense fallback={<OverlayChargement message="Chargement…" />}>
      <Contenu searchParams={props.searchParams} />
    </Suspense>
  );
}

/** Depuis un colis la commande est fixée ; depuis « Mes remboursements », le client la choisit. */
async function Contenu({ searchParams }: { searchParams: PageProps<"/remboursements/nouveau">["searchParams"] }) {
  const sp = await searchParams;
  const premier = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";
  const commande = premier(sp.commande);
  const numero = premier(sp.numero).slice(0, 40);
  return (
    <>
      <EnTeteTache
        titre="Demande de remboursement"
        retour={commande ? "/commandes" : "/remboursements"}
        libelleRetour={commande ? "Retour à mes commandes" : "Retour à mes remboursements"}
      />
      <PageProtegee suite={commande ? `/remboursements/nouveau?commande=${encodeURIComponent(commande)}&numero=${encodeURIComponent(numero)}` : "/remboursements/nouveau"}>
        <FormulaireRemboursement commandeId={commande} numero={numero} />
      </PageProtegee>
    </>
  );
}
