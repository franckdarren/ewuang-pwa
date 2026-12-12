import Image from "next/image";
import Link from "next/link";
import type { Article } from "@/lib/catalogue/types";
import { estEnPromotion, formatFcfa, prixEffectif } from "@/lib/format";

type Props = {
  article: Article;
  /** Les premières cartes visibles chargent leur image en priorité (LCP). */
  prioritaire?: boolean;
  /** Faux quand la source ne renvoie pas le stock (favoris) : pas de bandeau « Épuisé » à tort. */
  stockConnu?: boolean;
};

/** Image d'un article : la principale, sinon la première image de variation. */
export function imageArticle(a: Article): string | null {
  return a.image_principale ?? a.variations.find((v) => v.image)?.image ?? null;
}

export function CarteArticle({ article, prioritaire = false, stockConnu = true }: Props) {
  const image = imageArticle(article);
  const promo = estEnPromotion(article);
  const epuise = stockConnu && article.stock <= 0 && article.variations.every((v) => v.stock <= 0);

  return (
    <Link
      href={`/article/${article.id}`}
      className="group flex flex-col overflow-hidden rounded-2xl bg-white shadow-[0_1px_3px_rgba(24,51,86,0.08)] ring-1 ring-bordure/70 transition-shadow hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primaire"
    >
      <div className="relative aspect-square bg-surface">
        {image ? (
          <Image
            src={image}
            alt=""
            fill
            sizes="(min-width: 768px) 25vw, 50vw"
            priority={prioritaire}
            className="object-cover transition-transform duration-300 group-hover:scale-[1.03] motion-reduce:transition-none"
          />
        ) : (
          <div className="flex h-full items-center justify-center text-texte-secondaire/50" aria-hidden>
            <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
              <rect x="3" y="3" width="18" height="18" rx="3" />
              <circle cx="9" cy="9" r="2" />
              <path d="M21 15l-5-5L5 21" />
            </svg>
          </div>
        )}
        {promo && article.pourcentage_reduction > 0 && (
          <span className="absolute left-2 top-2 rounded-full bg-tertiaire px-2 py-0.5 text-xs font-bold text-primaire">
            −{article.pourcentage_reduction} %
          </span>
        )}
        {article.made_in_gabon && (
          <span className="absolute right-2 top-2 rounded-full bg-white/90 px-2 py-0.5 text-[11px] font-semibold text-succes">
            Made in Gabon
          </span>
        )}
        {epuise && (
          <span className="absolute inset-x-0 bottom-0 bg-primaire/80 py-1 text-center text-xs font-semibold text-white">
            Épuisé
          </span>
        )}
      </div>
      <div className="flex flex-1 flex-col gap-1 p-3">
        <h3 className="line-clamp-2 text-sm font-medium leading-snug text-texte">{article.nom}</h3>
        <div className="mt-auto flex flex-wrap items-baseline gap-x-2">
          <span className="font-bold text-primaire">{formatFcfa(prixEffectif(article))}</span>
          {promo && <span className="text-xs text-texte-secondaire line-through">{formatFcfa(article.prix)}</span>}
        </div>
        {article.vendeur && <p className="truncate text-xs text-texte-secondaire">{article.vendeur.name}</p>}
      </div>
    </Link>
  );
}
