import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { EnTete } from "@/components/coquille/EnTete";
import { ContenuOnglet } from "@/components/coquille/Ecran";
import { BarreRecherche } from "@/components/catalogue/BarreRecherche";
import { GrillePaginee, GrilleSquelette, RangeeProduits, RangeeSquelette } from "@/components/catalogue/Rangees";
import { EnTeteSection } from "@/components/catalogue/Sections";
import { numeroPage } from "@/lib/catalogue/pagination";
import { nouveautes, pageArticles, promotions } from "@/lib/catalogue/serveur";

export const metadata: Metadata = { title: "Boutique" };

/** Onglet « Boutique » d'ewg (`articleListe.dart`) : nouveautés, promotions, puis tous les articles en grille. */
export default function PageArticles(props: PageProps<"/articles">) {
  return (
    <>
      <EnTete />
      <ContenuOnglet>
        <div className="pb-4">
          <BarreRecherche />
        </div>
        <EnTeteSection icone="new_releases_rounded">Nouveaux Produits</EnTeteSection>
        <Suspense fallback={<RangeeSquelette />}>
          <Rangee source="nouveautes" />
        </Suspense>
        <div className="h-5" />
        <EnTeteSection icone="local_offer_rounded">Produits en Promotion</EnTeteSection>
        <Suspense fallback={<RangeeSquelette />}>
          <Rangee source="promotions" />
        </Suspense>
        <div className="h-5" />
        <EnTeteSection icone="grid_view_rounded">Tous les articles</EnTeteSection>
        <Suspense fallback={<GrilleSquelette />}>
          <Tous searchParams={props.searchParams} />
        </Suspense>
      </ContenuOnglet>
    </>
  );
}

async function Rangee({ source }: { source: "nouveautes" | "promotions" }) {
  await connection();
  const articles = source === "nouveautes" ? await nouveautes() : await promotions();
  if (articles.length === 0) return null;
  return (
    <div className="fondu-phase">
      <RangeeProduits articles={articles} nouveautes={source === "nouveautes"} />
    </div>
  );
}

async function Tous({ searchParams }: { searchParams: PageProps<"/articles">["searchParams"] }) {
  const page = numeroPage((await searchParams).page);
  return <GrillePaginee donnees={await pageArticles(page)} urlPage={(p) => `/articles?page=${p}`} titreVide="Aucun article disponible" />;
}
