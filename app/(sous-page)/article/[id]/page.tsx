import { Suspense } from "react";
import { LienRetour } from "@/components/animations/Glissement";
import { Icone } from "@/components/ui/Icone";
import { imageArticle } from "@/lib/catalogue/images";
import { article as lireArticle } from "@/lib/catalogue/serveur";
import { FicheArticle } from "./FicheArticle";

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

/** Fiche article — sous-page d'ewg (`ArticleDetailPage`), hors coquille. */
export default function PageArticle(props: PageProps<"/article/[id]">) {
  return (
    <Suspense fallback={<FicheSquelette />}>
      <Contenu params={props.params} />
    </Suspense>
  );
}

async function Contenu({ params }: { params: PageProps<"/article/[id]">["params"] }) {
  const { id } = await params;
  const a = await lireArticle(id);
  if (!a) {
    return (
      <main className="flex flex-1 flex-col items-center justify-center gap-3 px-6 text-center">
        <h1 className="titre-page text-primaire">Article indisponible</h1>
        <p className="text-ewg-base text-texte-secondaire">Il a peut-être été retiré par la boutique.</p>
        <LienRetour href="/articles" className="mt-3 rounded-2xl bg-primaire px-6 py-3.5 texte-bouton text-white">
          Voir les articles
        </LienRetour>
      </main>
    );
  }
  return <FicheArticle article={a} />;
}

/** Squelette au gabarit de la fiche : photo 42 % de l'écran, feuille blanche arrondie. */
function FicheSquelette() {
  return (
    <div aria-busy="true" aria-label="Chargement de l'article">
      <div className="shimmer relative h-[clamp(280px,42dvh,420px)] bg-primaire/5">
        <span className="absolute left-4 flex h-[42px] w-[42px] items-center justify-center rounded-full bg-white text-primaire" style={{ top: "calc(env(safe-area-inset-top) + 15px)" }}>
          <Icone nom="arrow_back_ios_new_rounded" taille={20} />
        </span>
      </div>
      <div className="relative -mt-7 space-y-3 rounded-t-[28px] bg-white px-4 pt-6">
        <div className="shimmer h-7 w-3/4 rounded bg-gray-200" />
        <div className="shimmer h-20 w-full rounded-2xl bg-gray-200" />
      </div>
    </div>
  );
}
