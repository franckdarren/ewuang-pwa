import type { Metadata } from "next";
import { Suspense } from "react";
import { EnTeteTache } from "@/components/coquille/EnTeteTache";
import { PageProtegee } from "@/components/session/PageProtegee";
import { OverlayChargement } from "@/components/ui/OverlayChargement";
import { FormulaireRemboursement } from "./FormulaireRemboursement";

export const metadata: Metadata = { title: "Demander un remboursement", robots: { index: false } };

export default function PageNouveauRemboursement(props: PageProps<"/remboursements/nouveau">) {
  return (
    <>
      <EnTeteTache titre="Demander un remboursement" retour="/commandes" libelleRetour="Retour à mes commandes" />
      <Suspense fallback={<OverlayChargement message="Chargement…" />}>
        <Contenu searchParams={props.searchParams} />
      </Suspense>
    </>
  );
}

async function Contenu({ searchParams }: { searchParams: PageProps<"/remboursements/nouveau">["searchParams"] }) {
  const sp = await searchParams;
  const premier = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";
  const commande = premier(sp.commande);
  const numero = premier(sp.numero).slice(0, 40);
  return (
    <PageProtegee suite={`/remboursements/nouveau?commande=${encodeURIComponent(commande)}&numero=${encodeURIComponent(numero)}`}>
      <FormulaireRemboursement commandeId={commande} numero={numero} />
    </PageProtegee>
  );
}
