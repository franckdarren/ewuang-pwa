import Link from "next/link";
import type { PageArticles } from "@/lib/catalogue/types";
import { CarteArticle } from "./CarteArticle";

type Props = {
  donnees: PageArticles;
  /** URL d'une page donnée, pour la pagination (`?page=n`). */
  urlPage: (page: number) => string;
  messageVide: string;
};

/** Grille paginée : liens « Précédent / Suivant » rendus côté serveur, sans JS. */
export function GrilleArticles({ donnees, urlPage, messageVide }: Props) {
  if (donnees.articles.length === 0) {
    return <p className="rounded-2xl bg-surface px-4 py-10 text-center text-sm text-texte-secondaire">{messageVide}</p>;
  }
  return (
    <>
      <ul className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {donnees.articles.map((a, i) => (
          <li key={a.id}>
            <CarteArticle article={a} prioritaire={i < 4} />
          </li>
        ))}
      </ul>
      {(donnees.page > 1 || donnees.aSuite) && (
        <nav aria-label="Pagination" className="mt-6 flex items-center justify-between gap-3">
          {donnees.page > 1 ? (
            <Link href={urlPage(donnees.page - 1)} className="rounded-xl px-4 py-2.5 font-semibold text-primaire ring-1 ring-bordure hover:bg-surface">
              ← Précédent
            </Link>
          ) : (
            <span />
          )}
          <span className="text-sm text-texte-secondaire">Page {donnees.page}</span>
          {donnees.aSuite ? (
            <Link href={urlPage(donnees.page + 1)} className="rounded-xl bg-primaire px-4 py-2.5 font-semibold text-white hover:bg-primaire/90">
              Suivant →
            </Link>
          ) : (
            <span />
          )}
        </nav>
      )}
    </>
  );
}

/** Squelette pendant le chargement d'une grille. */
export function GrilleSquelette({ nombre = 8 }: { nombre?: number }) {
  return (
    <ul className="grid grid-cols-2 gap-3 md:grid-cols-4" aria-busy="true" aria-label="Chargement des articles">
      {Array.from({ length: nombre }, (_, i) => (
        <li key={i} className="overflow-hidden rounded-2xl ring-1 ring-bordure/70">
          <div className="aspect-square animate-pulse bg-surface motion-reduce:animate-none" />
          <div className="space-y-2 p-3">
            <div className="h-3 w-4/5 animate-pulse rounded bg-surface motion-reduce:animate-none" />
            <div className="h-3 w-1/2 animate-pulse rounded bg-surface motion-reduce:animate-none" />
          </div>
        </li>
      ))}
    </ul>
  );
}

/** Lit `?page=` de façon sûre. */
export function numeroPage(v: string | string[] | undefined): number {
  const n = Number(Array.isArray(v) ? v[0] : v);
  return Number.isInteger(n) && n >= 1 && n <= 500 ? n : 1;
}
