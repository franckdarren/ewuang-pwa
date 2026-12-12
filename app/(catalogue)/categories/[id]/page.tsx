import { Suspense } from "react";
import { BarreTitre, ContenuOnglet } from "@/components/coquille/Ecran";
import { GrillePaginee, GrilleSquelette } from "@/components/catalogue/Rangees";
import { numeroPage } from "@/lib/catalogue/pagination";
import { categories, pageCategorie } from "@/lib/catalogue/serveur";
import { PucesCategories } from "../PucesCategories";

export async function generateMetadata(props: PageProps<"/categories/[id]">) {
  const { id } = await props.params;
  const c = (await categories()).find((x) => x.id === id);
  return { title: c?.nom ?? "Catégorie" };
}

/** Même écran que l'onglet Catégories, la puce de la catégorie choisie active. */
export default function PageCategorie(props: PageProps<"/categories/[id]">) {
  return (
      <>
      <BarreTitre titre="Articles par catégorie" />
      <ContenuOnglet>
        <Suspense fallback={<div className="h-[72px]" />}>
          <Puces params={props.params} />
        </Suspense>
        <div className="mt-3">
          <Suspense fallback={<GrilleSquelette />}>
            <Contenu params={props.params} searchParams={props.searchParams} />
          </Suspense>
        </div>
      </ContenuOnglet>
      </>
  );
}

async function Puces({ params }: { params: PageProps<"/categories/[id]">["params"] }) {
  const { id } = await params;
  return <PucesCategories actif={id} />;
}

async function Contenu({
  params,
  searchParams,
}: {
  params: PageProps<"/categories/[id]">["params"];
  searchParams: PageProps<"/categories/[id]">["searchParams"];
}) {
  const { id } = await params;
  const page = numeroPage((await searchParams).page);
  return (
    <GrillePaginee
      donnees={await pageCategorie(id, page)}
      urlPage={(p) => `/categories/${id}?page=${p}`}
      titreVide="Aucun article dans cette catégorie pour le moment."
    />
  );
}
