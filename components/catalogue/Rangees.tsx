import Link from "next/link";
import { EntreeCarte } from "@/components/animations/EntreeCarte";
import type { Article, PageArticles } from "@/lib/catalogue/types";
import { CarteProduit } from "./CarteProduit";

/**
 * Dispositions de cartes d'ewg :
 * - rangée horizontale (PromoProduits, NouveauxProduits) : cartes de 170 px,
 *   12 px d'écart, défilement jusqu'au bord de l'écran ;
 * - grille (Tous les articles) : 2 colonnes, 16 px d'écart.
 * Entrée en cascade (`EntreeCarte`) dans les deux cas.
 */

export function RangeeProduits({ articles, nouveautes = false }: { articles: Article[]; nouveautes?: boolean }) {
  return (
    <ul className="-mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-2.5 pt-1 scrollbar-none">
      {articles.map((a, i) => (
        <li key={a.id} className="w-42.5 shrink-0 snap-start">
          <EntreeCarte rang={i}>
            <CarteProduit article={a} nouveau={nouveautes} prioritaire={i < 2} />
          </EntreeCarte>
        </li>
      ))}
    </ul>
  );
}

export function GrilleProduits({ articles, stockConnu = true }: { articles: Article[]; stockConnu?: boolean }) {
  return (
    <ul className="grid grid-cols-2 gap-4 md:grid-cols-4">
      {articles.map((a, i) => (
        <li key={a.id}>
          <EntreeCarte rang={i}>
            <CarteProduit article={a} prioritaire={i < 4} stockConnu={stockConnu} />
          </EntreeCarte>
        </li>
      ))}
    </ul>
  );
}

/** Grille + boutons de pagination (« Voir plus d'articles »), ou état vide d'ewg. */
export function GrillePaginee({
  donnees,
  urlPage,
  titreVide,
}: {
  donnees: PageArticles;
  urlPage: (page: number) => string;
  titreVide: string;
}) {
  if (donnees.articles.length === 0) {
    return <p className="rounded-2xl bg-white/70 px-4 py-10 text-center text-ewg-md font-medium text-texte-secondaire">{titreVide}</p>;
  }
  return (
    <div className="fondu-phase space-y-5">
      <GrilleProduits articles={donnees.articles} />
      {(donnees.page > 1 || donnees.aSuite) && (
        <nav aria-label="Pagination" className="flex justify-center gap-3">
          {donnees.page > 1 && (
            <Link href={urlPage(donnees.page - 1)} className="flex h-12 items-center rounded-[14px] border border-primaire/20 bg-white px-6 text-ewg-base font-semibold text-primaire">
              Précédents
            </Link>
          )}
          {donnees.aSuite && (
            <Link href={urlPage(donnees.page + 1)} className="flex h-12 items-center rounded-[14px] bg-primaire px-6 text-ewg-base font-semibold text-white">
              Voir plus d&apos;articles
            </Link>
          )}
        </nav>
      )}
    </div>
  );
}

/** ProductCardSkeleton : même gabarit, reflet `Shimmer`. */
export function SqueletteCarte() {
  return (
    <div className="shimmer flex h-69 flex-col overflow-hidden rounded-2xl bg-white shadow-carte" aria-hidden>
      <div className="flex-1 bg-gray-300" />
      <div className="space-y-1.5 px-2.5 py-2">
        <div className="h-3 w-full rounded bg-gray-300" />
        <div className="h-2.5 w-19.5 rounded bg-gray-300" />
        <div className="h-3.5 w-23 rounded bg-gray-300" />
        <div className="h-7.5 w-full rounded-lg bg-gray-300" />
      </div>
    </div>
  );
}

export function RangeeSquelette() {
  return (
    <ul className="-mx-4 flex gap-3 overflow-hidden px-4 pb-2.5 pt-1" aria-busy="true" aria-label="Chargement">
      {[0, 1, 2].map((i) => (
        <li key={i} className="w-42.5 shrink-0">
          <SqueletteCarte />
        </li>
      ))}
    </ul>
  );
}

export function GrilleSquelette({ nombre = 6 }: { nombre?: number }) {
  return (
    <ul className="grid grid-cols-2 gap-4 md:grid-cols-4" aria-busy="true" aria-label="Chargement">
      {Array.from({ length: nombre }, (_, i) => (
        <li key={i}>
          <SqueletteCarte />
        </li>
      ))}
    </ul>
  );
}
