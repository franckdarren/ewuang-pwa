import type { Metadata } from "next";
import { Suspense } from "react";
import { BarreTitre, ContenuOnglet } from "@/components/coquille/Ecran";
import { GrilleSquelette } from "@/components/catalogue/Rangees";
import { numeroPage } from "@/lib/catalogue/pagination";
import { pageArticles } from "@/lib/catalogue/serveur";
import { GrillePaginee } from "@/components/catalogue/Rangees";
import { PucesCategories } from "./PucesCategories";

export const metadata: Metadata = { title: "Catégories" };

/**
 * Onglet « Catégories » d'ewg (`categoriespage.dart`) : titre « Articles par
 * catégorie », puces de catégories (« Tous » actif ici), grille d'articles.
 */
export default function PageCategories(props: PageProps<"/categories">) {
  return (
      <>
      <BarreTitre titre="Articles par catégorie" />
      <ContenuOnglet>
        <Suspense fallback={<div className="h-[72px]" />}>
          <PucesCategories actif={null} />
        </Suspense>
        <div className="mt-3">
          <Suspense fallback={<GrilleSquelette />}>
            <Tous searchParams={props.searchParams} />
          </Suspense>
        </div>
      </ContenuOnglet>
      </>
  );
}

async function Tous({ searchParams }: { searchParams: PageProps<"/categories">["searchParams"] }) {
  const page = numeroPage((await searchParams).page);
  return <GrillePaginee donnees={await pageArticles(page)} urlPage={(p) => `/categories?page=${p}`} titreVide="Aucun article" />;
}
