import type { Metadata } from "next";
import { Suspense } from "react";
import { EnTeteTache } from "@/components/coquille/EnTeteTache";
import { OverlayChargement } from "@/components/ui/OverlayChargement";
import { SuiviPaiement } from "./SuiviPaiement";

export const metadata: Metadata = { title: "Paiement", robots: { index: false } };

export default function PagePaiement(props: PageProps<"/paiement/[id]">) {
  return (
    <>
      <EnTeteTache titre="Statut du paiement" retour="/" libelleRetour="Accueil" />
      <Suspense fallback={<OverlayChargement message="Chargement…" />}>
        <Contenu params={props.params} />
      </Suspense>
    </>
  );
}

async function Contenu({ params }: { params: PageProps<"/paiement/[id]">["params"] }) {
  const { id } = await params;
  return <SuiviPaiement paiementId={id} />;
}
