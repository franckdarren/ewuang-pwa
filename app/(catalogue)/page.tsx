import { connection } from "next/server";
import { EnTete } from "@/components/coquille/EnTete";
import { ContenuOnglet } from "@/components/coquille/Ecran";
import { Suspense } from "react";
import { BarreRecherche } from "@/components/catalogue/BarreRecherche";
import { RangeeProduits, RangeeSquelette } from "@/components/catalogue/Rangees";
import { BarreFiltres, PuceFiltre, TitreSection, iconeCategorie } from "@/components/catalogue/Sections";
import { categories, nouveautes, promotions } from "@/lib/catalogue/serveur";

/**
 * Accueil — `ClientHomePage` d'ewg, même ordre : recherche, catégories,
 * Promotions (remontées au-dessus des nouveautés : c'est la section qui
 * convertit le mieux), Nouveaux produits.
 *
 * Sections rendues à la requête (`connection()`), servies depuis le cache
 * serveur : rendues au build, elles figeraient le catalogue du moment.
 */
export default function PageAccueil() {
  return (
    <>
      <EnTete />
      <ContenuOnglet>
        <div className="pb-4">
          <BarreRecherche />
        </div>

        <TitreSection>Catégories</TitreSection>
        <Suspense fallback={<PucesSquelette />}>
          <PucesCategories />
        </Suspense>

        <div className="mt-5 mb-2.5">
          <TitreSection voirTout="/articles">Promotions</TitreSection>
        </div>
        <Suspense fallback={<RangeeSquelette />}>
          <Promotions />
        </Suspense>

        <div className="mt-6 mb-2.5">
          <TitreSection voirTout="/articles">Nouveaux produits</TitreSection>
        </div>
        <Suspense fallback={<RangeeSquelette />}>
          <Nouveautes />
        </Suspense>
      </ContenuOnglet>
    </>
  );
}

function PucesSquelette() {
  return (
    <BarreFiltres>
      {[70, 90, 80, 100, 75].map((l) => (
        <span key={l} className="shimmer h-11 shrink-0 rounded-[20px] bg-gray-200" style={{ width: l }} />
      ))}
    </BarreFiltres>
  );
}

async function PucesCategories() {
  await connection();
  const liste = await categories();
  return (
    <div className="fondu-phase">
      <BarreFiltres>
        <PuceFiltre libelle="Tous" icone="grid_view_rounded" actif href="/categories" />
        {liste.map((c) => (
          <PuceFiltre key={c.id} libelle={c.nom} icone={iconeCategorie(c.nom)} actif={false} href={`/categories/${c.id}`} />
        ))}
      </BarreFiltres>
    </div>
  );
}

async function Promotions() {
  await connection();
  const articles = await promotions();
  if (articles.length === 0) return <Vide texte="Aucune promotion en ce moment." />;
  return (
    <div className="fondu-phase">
      <RangeeProduits articles={articles} />
    </div>
  );
}

async function Nouveautes() {
  await connection();
  const articles = await nouveautes();
  if (articles.length === 0) return <Vide texte="Le catalogue est momentanément indisponible. Réessayez dans un instant." />;
  return (
    <div className="fondu-phase">
      <RangeeProduits articles={articles} nouveautes />
    </div>
  );
}

function Vide({ texte }: { texte: string }) {
  return <p className="rounded-2xl bg-white/70 px-4 py-8 text-center text-ewg-md text-texte-secondaire">{texte}</p>;
}
