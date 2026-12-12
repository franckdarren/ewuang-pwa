import type { Metadata } from "next";
import { Suspense } from "react";
import { BarreRecherche } from "@/components/catalogue/BarreRecherche";
import { EnTeteTache } from "@/components/coquille/EnTeteTache";
import { GrillePaginee, GrilleSquelette } from "@/components/catalogue/Rangees";
import { numeroPage } from "@/lib/catalogue/pagination";
import { recherche } from "@/lib/catalogue/serveur";

export const metadata: Metadata = { title: "Recherche", robots: { index: false } };

/** `/rechercheResultat` d'ewg : sous-page avec sa barre d'application. */
export default function PageRecherche(props: PageProps<"/recherche">) {
  return (
    <>
      <EnTeteTache titre="Recherche" retour="/" />
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 pt-3" style={{ paddingBottom: "calc(env(safe-area-inset-bottom) + 1.5rem)" }}>
        <Suspense fallback={<GrilleSquelette />}>
          <Resultats searchParams={props.searchParams} />
        </Suspense>
      </main>
    </>
  );
}

async function Resultats({ searchParams }: { searchParams: PageProps<"/recherche">["searchParams"] }) {
  const sp = await searchParams;
  const brut = Array.isArray(sp.q) ? sp.q[0] : sp.q;
  const q = (brut ?? "").trim().slice(0, 100);
  return (
    <div>
      <div className="pb-4">
        <BarreRecherche initiale={q} />
      </div>
      {q.length < 2 ? (
        <p className="rounded-2xl bg-white/70 px-4 py-10 text-center text-ewg-md text-texte-secondaire">
          Saisissez au moins deux lettres pour lancer la recherche.
        </p>
      ) : (
        <>
          <h1 className="titre-section mb-3 text-primaire">
            Résultats pour « <span className="wrap-break-word">{q}</span> »
          </h1>
          <GrillePaginee
            donnees={await recherche(q, numeroPage(sp.page))}
            urlPage={(p) => `/recherche?q=${encodeURIComponent(q)}&page=${p}`}
            titreVide="Aucun article ne correspond à votre recherche."
          />
        </>
      )}
    </div>
  );
}
