import Link from "next/link";
import { Suspense } from "react";
import { GrilleArticles, GrilleSquelette, numeroPage } from "@/components/catalogue/GrilleArticles";
import { categories, pageCategorie } from "@/lib/catalogue/serveur";

export async function generateMetadata(props: PageProps<"/categories/[id]">) {
  const { id } = await props.params;
  const c = (await categories()).find((x) => x.id === id);
  return { title: c?.nom ?? "Catégorie" };
}

export default function PageCategorie(props: PageProps<"/categories/[id]">) {
  return (
    <>
      <Link href="/categories" className="mb-2 inline-block text-sm font-medium text-primaire hover:underline">
        ← Catégories
      </Link>
      <Suspense fallback={<GrilleSquelette />}>
        <Contenu params={props.params} searchParams={props.searchParams} />
      </Suspense>
    </>
  );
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
  const [liste, donnees] = await Promise.all([categories(), pageCategorie(id, page)]);
  const nom = liste.find((c) => c.id === id)?.nom ?? "Catégorie";
  return (
    <>
      <h1 className="mb-4 text-xl font-bold text-primaire">{nom}</h1>
      <GrilleArticles
        donnees={donnees}
        urlPage={(p) => `/categories/${id}?page=${p}`}
        messageVide="Aucun article dans cette catégorie pour le moment."
      />
    </>
  );
}
