import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { CarteArticle } from "@/components/catalogue/CarteArticle";
import { GrilleSquelette } from "@/components/catalogue/GrilleArticles";
import { categories, nouveautes, promotions } from "@/lib/catalogue/serveur";

/**
 * Accueil : promotions, catégories, nouveautés.
 *
 * Les sections sont rendues à la requête (`connection()`), servies depuis le
 * cache serveur de `lib/catalogue/serveur.ts`. Rendues au build, elles
 * figeraient le catalogue du moment — ou une liste vide si l'API était
 * injoignable depuis la machine de build.
 */
export default function PageAccueil() {
  return (
    <div className="space-y-8">
      <Suspense fallback={<SectionSquelette titre="Promotions" />}>
        <SectionPromotions />
      </Suspense>
      <Suspense fallback={<div className="h-10 animate-pulse rounded-full bg-surface" />}>
        <RubanCategories />
      </Suspense>
      <Suspense fallback={<SectionSquelette titre="Nouveautés" />}>
        <SectionNouveautes />
      </Suspense>
    </div>
  );
}

function Titre({ children, lien }: { children: string; lien?: { href: string; libelle: string } }) {
  return (
    <div className="mb-3 flex items-end justify-between">
      <h2 className="text-lg font-bold text-primaire">{children}</h2>
      {lien && (
        <Link href={lien.href} className="text-sm font-semibold text-secondaire-fonce hover:underline">
          {lien.libelle}
        </Link>
      )}
    </div>
  );
}

function SectionSquelette({ titre }: { titre: string }) {
  return (
    <section>
      <Titre>{titre}</Titre>
      <GrilleSquelette nombre={4} />
    </section>
  );
}

async function SectionPromotions() {
  await connection();
  const articles = await promotions();
  if (articles.length === 0) return null;
  return (
    <section aria-labelledby="titre-promotions">
      <div id="titre-promotions">
        <Titre lien={{ href: "/articles", libelle: "Tout voir" }}>Promotions</Titre>
      </div>
      {/* Ruban horizontal à défilement aimanté, comme le carrousel d'ewg. */}
      <ul className="-mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-2 scrollbar-none">
        {articles.map((a, i) => (
          <li key={a.id} className="w-40 shrink-0 snap-start">
            <CarteArticle article={a} prioritaire={i < 2} />
          </li>
        ))}
      </ul>
    </section>
  );
}

async function RubanCategories() {
  await connection();
  const liste = await categories();
  if (liste.length === 0) return null;
  return (
    <nav aria-label="Catégories">
      <ul className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 scrollbar-none">
        {liste.map((c) => (
          <li key={c.id} className="shrink-0">
            <Link
              href={`/categories/${c.id}`}
              className="block rounded-full bg-surface px-4 py-2 text-sm font-medium text-primaire ring-1 ring-bordure hover:bg-secondaire/20"
            >
              {c.nom}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

async function SectionNouveautes() {
  await connection();
  const articles = await nouveautes();
  return (
    <section aria-labelledby="titre-nouveautes">
      <div id="titre-nouveautes">
        <Titre lien={{ href: "/articles", libelle: "Tout voir" }}>Nouveautés</Titre>
      </div>
      {articles.length === 0 ? (
        <p className="rounded-2xl bg-surface px-4 py-10 text-center text-sm text-texte-secondaire">
          Le catalogue est momentanément indisponible. Réessayez dans un instant.
        </p>
      ) : (
        <ul className="grid grid-cols-2 gap-3 md:grid-cols-4">
          {articles.map((a) => (
            <li key={a.id}>
              <CarteArticle article={a} />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
