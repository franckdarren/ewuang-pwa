import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { imageArticle } from "@/components/catalogue/CarteArticle";
import { article as lireArticle } from "@/lib/catalogue/serveur";
import type { Article } from "@/lib/catalogue/types";
import { estEnPromotion, formatFcfa, prixEffectif } from "@/lib/format";
import { BoutonFavori } from "./BoutonFavori";
import { SelecteurAchat } from "./SelecteurAchat";

export async function generateMetadata(props: PageProps<"/article/[id]">) {
  const { id } = await props.params;
  const a = await lireArticle(id);
  if (!a) return { title: "Article indisponible", robots: { index: false } };
  const image = imageArticle(a);
  return {
    title: a.nom,
    description: a.description.slice(0, 160) || `${a.nom} sur Ewuang.`,
    openGraph: { title: a.nom, images: image ? [image] : undefined },
  };
}

export default function PageArticle(props: PageProps<"/article/[id]">) {
  return (
    <Suspense fallback={<FicheSquelette />}>
      <Fiche params={props.params} />
    </Suspense>
  );
}

function FicheSquelette() {
  return (
    <div aria-busy="true" className="space-y-4">
      <div className="-mx-4 aspect-square animate-pulse bg-surface motion-reduce:animate-none" />
      <div className="h-6 w-3/4 animate-pulse rounded bg-surface" />
      <div className="h-5 w-1/3 animate-pulse rounded bg-surface" />
    </div>
  );
}

/** Image principale puis images de variation, sans doublon. */
function galerie(a: Article): string[] {
  const urls = [a.image_principale, ...a.variations.map((v) => v.image)].filter((u): u is string => !!u);
  return [...new Set(urls)];
}

async function Fiche({ params }: { params: PageProps<"/article/[id]">["params"] }) {
  const { id } = await params;
  const a = await lireArticle(id);

  if (!a) {
    return (
      <div className="py-16 text-center">
        <h1 className="text-xl font-bold text-primaire">Article indisponible</h1>
        <p className="mt-2 text-sm text-texte-secondaire">Il a peut-être été retiré par la boutique.</p>
        <Link href="/articles" className="mt-6 inline-block rounded-xl bg-primaire px-5 py-3 font-semibold text-white">
          Voir les articles
        </Link>
      </div>
    );
  }

  const images = galerie(a);
  const promo = estEnPromotion(a);

  return (
    <article className="space-y-5">
      <div className="relative">
      <div className="absolute right-0 top-3 z-10">
        <BoutonFavori articleId={a.id} />
      </div>
      {images.length > 0 ? (
        <ul
          aria-label="Photos de l'article"
          className="-mx-4 flex snap-x snap-mandatory overflow-x-auto bg-surface scrollbar-none"
        >
          {images.map((src, i) => (
            <li key={src} className="relative aspect-square w-full shrink-0 snap-center">
              <Image
                src={src}
                alt={i === 0 ? a.nom : `${a.nom}, photo ${i + 1}`}
                fill
                sizes="(min-width: 768px) 768px, 100vw"
                priority={i === 0}
                className="object-contain"
              />
            </li>
          ))}
        </ul>
      ) : (
        <div className="-mx-4 aspect-4/3 bg-surface" aria-hidden />
      )}
      </div>
      {images.length > 1 && (
        <p className="-mt-3 text-center text-xs text-texte-secondaire">
          {images.length} photos — faites glisser pour les voir
        </p>
      )}

      <header className="space-y-2">
        <div className="flex flex-wrap gap-2">
          {a.made_in_gabon && (
            <span className="rounded-full bg-succes/10 px-2.5 py-0.5 text-xs font-semibold text-succes">Made in Gabon</span>
          )}
          {promo && a.pourcentage_reduction > 0 && (
            <span className="rounded-full bg-tertiaire px-2.5 py-0.5 text-xs font-bold text-primaire">
              −{a.pourcentage_reduction} %
            </span>
          )}
        </div>
        <h1 className="text-2xl font-bold leading-tight text-texte">{a.nom}</h1>
        <p className="flex flex-wrap items-baseline gap-x-3">
          <span className="text-2xl font-bold text-primaire">{formatFcfa(prixEffectif(a))}</span>
          {promo && <span className="text-texte-secondaire line-through">{formatFcfa(a.prix)}</span>}
        </p>
      </header>

      <SelecteurAchat article={a} image={imageArticle(a)} />

      {a.vendeur && (
        <section className="flex items-center gap-3 rounded-2xl bg-surface p-3">
          <div className="relative h-11 w-11 shrink-0 overflow-hidden rounded-full bg-white ring-1 ring-bordure">
            {a.vendeur.url_logo && <Image src={a.vendeur.url_logo} alt="" fill sizes="44px" className="object-cover" />}
          </div>
          <div className="min-w-0">
            <p className="text-xs text-texte-secondaire">Vendu par</p>
            <p className="flex items-center gap-1 truncate font-semibold text-texte">
              {a.vendeur.name}
              {a.vendeur.is_certified && (
                <svg width="16" height="16" viewBox="0 0 24 24" className="shrink-0 text-secondaire-fonce" aria-label="Boutique certifiée">
                  <path fill="currentColor" d="M12 2l2.4 2.2 3.2-.4.9 3.1 2.9 1.5-1 3.1 1 3.1-2.9 1.5-.9 3.1-3.2-.4L12 22l-2.4-2.2-3.2.4-.9-3.1-2.9-1.5 1-3.1-1-3.1 2.9-1.5.9-3.1 3.2.4z" />
                  <path d="M8 12l3 3 5-6" fill="none" stroke="#fff" strokeWidth="2" />
                </svg>
              )}
            </p>
          </div>
        </section>
      )}

      {a.description && (
        <section>
          <h2 className="mb-2 font-semibold text-primaire">Description</h2>
          <p className="whitespace-pre-line text-sm leading-relaxed text-texte">{a.description}</p>
        </section>
      )}
    </article>
  );
}
