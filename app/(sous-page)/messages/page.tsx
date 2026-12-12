import type { Metadata } from "next";
import { Suspense } from "react";
import { EnTeteTache } from "@/components/coquille/EnTeteTache";
import { PageProtegee } from "@/components/session/PageProtegee";
import { OverlayChargement } from "@/components/ui/OverlayChargement";
import { ListeFils } from "./ListeFils";

export const metadata: Metadata = { title: "Messages", robots: { index: false } };

export default function PageMessages(props: PageProps<"/messages">) {
  return (
    <>
      <EnTeteTache titre="Mes messages" retour="/profil" />
      <Suspense fallback={<OverlayChargement message="Chargement…" />}>
        <Contenu searchParams={props.searchParams} />
      </Suspense>
    </>
  );
}

async function Contenu({ searchParams }: { searchParams: PageProps<"/messages">["searchParams"] }) {
  const sp = await searchParams;
  const reclamation = (Array.isArray(sp.reclamation) ? sp.reclamation[0] : sp.reclamation) ?? null;
  return (
    <PageProtegee suite={reclamation ? `/messages?reclamation=${encodeURIComponent(reclamation)}` : "/messages"}>
      <ListeFils reclamationId={reclamation} />
    </PageProtegee>
  );
}
