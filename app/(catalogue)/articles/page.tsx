import type { Metadata } from "next";
import { Suspense } from "react";
import { GrilleArticles, GrilleSquelette, numeroPage } from "@/components/catalogue/GrilleArticles";
import { pageArticles } from "@/lib/catalogue/serveur";

export const metadata: Metadata = { title: "Tous les articles" };

export default function PageArticles(props: PageProps<"/articles">) {
  return (
    <>
      <h1 className="mb-4 text-xl font-bold text-primaire">Tous les articles</h1>
      <Suspense fallback={<GrilleSquelette />}>
        <Liste searchParams={props.searchParams} />
      </Suspense>
    </>
  );
}

async function Liste({ searchParams }: { searchParams: PageProps<"/articles">["searchParams"] }) {
  const page = numeroPage((await searchParams).page);
  const donnees = await pageArticles(page);
  return (
    <GrilleArticles
      donnees={donnees}
      urlPage={(p) => `/articles?page=${p}`}
      messageVide="Aucun article pour le moment."
    />
  );
}
