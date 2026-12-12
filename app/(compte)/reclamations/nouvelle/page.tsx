import type { Metadata } from "next";
import { Suspense } from "react";
import { EnTeteTache } from "@/components/coquille/EnTeteTache";
import { PageProtegee } from "@/components/session/PageProtegee";
import { OverlayChargement } from "@/components/ui/OverlayChargement";
import { FormulaireReclamation } from "./FormulaireReclamation";

export const metadata: Metadata = { title: "Signaler un problème", robots: { index: false } };

export default function PageNouvelleReclamation(props: PageProps<"/reclamations/nouvelle">) {
  return (
    <>
      <EnTeteTache titre="Signaler un problème" retour="/commandes" libelleRetour="Retour à mes commandes" />
      <Suspense fallback={<OverlayChargement message="Chargement…" />}>
        <Contenu searchParams={props.searchParams} />
      </Suspense>
    </>
  );
}

async function Contenu({ searchParams }: { searchParams: PageProps<"/reclamations/nouvelle">["searchParams"] }) {
  const sp = await searchParams;
  const premier = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";
  const commande = premier(sp.commande);
  const numero = premier(sp.numero).slice(0, 40);
  return (
    <PageProtegee suite={`/reclamations/nouvelle?commande=${encodeURIComponent(commande)}&numero=${encodeURIComponent(numero)}`}>
      <FormulaireReclamation commandeId={commande} numero={numero} />
    </PageProtegee>
  );
}
