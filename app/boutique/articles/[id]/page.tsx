import { Suspense } from "react";
import { GardeBoutique } from "@/components/session/GardeBoutique";
import { ListeChargement } from "@/components/ui/EtatsListe";
import { ModifierArticle } from "./ModifierArticle";

export const metadata = { title: "Modifier l'article" };

export default function PageModifierArticle(props: PageProps<"/boutique/articles/[id]">) {
  return (
    <Suspense fallback={<ListeChargement />}>
      <Contenu params={props.params} />
    </Suspense>
  );
}

async function Contenu({ params }: { params: PageProps<"/boutique/articles/[id]">["params"] }) {
  const { id } = await params;
  return (
    <GardeBoutique suite={`/boutique/articles/${encodeURIComponent(id)}`}>
      <ModifierArticle articleId={id} />
    </GardeBoutique>
  );
}
