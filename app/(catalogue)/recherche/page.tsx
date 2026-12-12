import type { Metadata } from "next";
import { Suspense } from "react";
import { GrilleArticles, GrilleSquelette, numeroPage } from "@/components/catalogue/GrilleArticles";
import { recherche } from "@/lib/catalogue/serveur";

export const metadata: Metadata = { title: "Recherche", robots: { index: false } };

export default function PageRecherche(props: PageProps<"/recherche">) {
  return (
    <Suspense fallback={<GrilleSquelette />}>
      <Resultats searchParams={props.searchParams} />
    </Suspense>
  );
}

async function Resultats({ searchParams }: { searchParams: PageProps<"/recherche">["searchParams"] }) {
  const sp = await searchParams;
  const brut = Array.isArray(sp.q) ? sp.q[0] : sp.q;
  const q = (brut ?? "").trim().slice(0, 100);
  if (q.length < 2) {
    return (
      <p className="rounded-2xl bg-surface px-4 py-10 text-center text-sm text-texte-secondaire">
        Saisissez au moins deux lettres dans la barre de recherche.
      </p>
    );
  }
  const page = numeroPage(sp.page);
  const donnees = await recherche(q, page);
  return (
    <>
      <h1 className="mb-4 text-xl font-bold text-primaire">
        Résultats pour « <span className="wrap-break-word">{q}</span> »
      </h1>
      <GrilleArticles
        donnees={donnees}
        urlPage={(p) => `/recherche?q=${encodeURIComponent(q)}&page=${p}`}
        messageVide="Aucun article ne correspond à votre recherche."
      />
    </>
  );
}
