import type { Metadata } from "next";
import { Suspense } from "react";
import { PageProtegee } from "@/components/session/PageProtegee";
import { OverlayChargement } from "@/components/ui/OverlayChargement";
import { Conversation } from "./Conversation";

export const metadata: Metadata = { title: "Discussion", robots: { index: false } };

export default function PageConversation(props: PageProps<"/messages/[id]">) {
  return (
    <Suspense fallback={<OverlayChargement message="Chargement…" />}>
      <Contenu params={props.params} />
    </Suspense>
  );
}

async function Contenu({ params }: { params: PageProps<"/messages/[id]">["params"] }) {
  const { id } = await params;
  return (
    <PageProtegee suite={`/messages/${encodeURIComponent(id)}`}>
      <Conversation filId={id} />
    </PageProtegee>
  );
}
