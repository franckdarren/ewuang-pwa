import { Suspense } from "react";
import { LienRetour } from "@/components/animations/Glissement";
import { GrilleSquelette } from "@/components/catalogue/Rangees";
import { Icone, type NomIcone } from "@/components/ui/Icone";
import { articlesBoutique, vitrine, type Vitrine } from "@/lib/catalogue/serveur";
import { ArticlesVitrine } from "./ArticlesVitrine";
import { BarreVitrine } from "./BarreVitrine";
import { ContacterBoutique } from "./ContacterBoutique";

export async function generateMetadata(props: PageProps<"/boutiques/[id]">) {
  const { id } = await props.params;
  const v = await vitrine(id);
  if (!v) return { title: "Boutique indisponible", robots: { index: false } };
  return {
    title: v.nom,
    description: v.description?.slice(0, 160) || `Les articles de ${v.nom} sur Ewuang.`,
    openGraph: { title: v.nom, images: v.logo ? [v.logo] : undefined },
  };
}

/**
 * Vitrine d'une boutique (`BoutiqueShopClientPage` d'ewg), ouverte depuis la
 * fiche d'un article : en-tête dégradé au logo, détails, « Contacter la
 * boutique », recherche et grille de ses articles disponibles.
 */
export default function PageVitrine(props: PageProps<"/boutiques/[id]">) {
  return (
    <Suspense fallback={<Squelette />}>
      <Contenu params={props.params} searchParams={props.searchParams} />
    </Suspense>
  );
}

/** Page d'origine (`?depuis=/article/…`) : seulement un chemin interne, jamais une URL tierce. */
function origine(v: string | string[] | undefined): string {
  const brut = Array.isArray(v) ? v[0] : v;
  return brut && /^\/(?!\/)[\w\-/]*$/.test(brut) ? brut : "/articles";
}

async function Contenu({ params, searchParams }: { params: PageProps<"/boutiques/[id]">["params"]; searchParams: PageProps<"/boutiques/[id]">["searchParams"] }) {
  const [{ id }, sp] = await Promise.all([params, searchParams]);
  const retour = origine(sp.depuis);
  const [v, articles] = await Promise.all([vitrine(id), articlesBoutique(id)]);
  if (!v) {
    return (
      <main className="flex flex-1 flex-col items-center justify-center gap-3 px-6 text-center" style={{ minHeight: "100dvh" }}>
        <h1 className="titre-page text-primaire">Boutique indisponible</h1>
        <p className="text-ewg-base text-texte-secondaire">Elle n&apos;est peut-être plus en ligne.</p>
        <LienRetour href="/articles" className="mt-3 rounded-2xl bg-primaire px-6 py-3.5 texte-bouton text-white">
          Voir les articles
        </LienRetour>
      </main>
    );
  }

  // `estDisponible` d'ewg : en vente, avec un prix et du stock.
  const disponibles = articles.filter((a) => a.prix > 0 && a.stock > 0);
  const lignes = details(v);

  return (
    <>
      <BarreVitrine nom={v.nom} retour={retour} />
      <EnTete vitrine={v} retour={retour} />
      <main className="mx-auto w-full max-w-3xl px-4 pb-8 pt-4">
        {lignes.length > 0 && (
          <section className="mb-4">
            <h2 className="flex items-center gap-2 text-ewg-lg font-bold text-primaire">
              <Icone nom="store_rounded" taille={20} className="text-secondaire" />
              Détails de la boutique
            </h2>
            <div className="mt-3 space-y-3 rounded-[14px] bg-white p-4 shadow-[0_2px_8px_rgb(0_0_0/0.05)]">
              {lignes.map((l) => (
                <p key={l.libelle} className="flex gap-2.5">
                  <Icone nom={l.icone} taille={18} className="mt-0.5 shrink-0 text-secondaire" />
                  <span className="min-w-0">
                    <span className="block text-ewg-xs font-medium text-primaire/50">{l.libelle}</span>
                    <span className="mt-0.5 block whitespace-pre-line text-ewg-base font-semibold text-primaire">{l.valeur}</span>
                  </span>
                </p>
              ))}
            </div>
          </section>
        )}
        <ContacterBoutique boutiqueId={v.id} />
        <ArticlesVitrine articles={disponibles} />
      </main>
    </>
  );
}

function details(v: Vitrine): { icone: NomIcone; libelle: string; valeur: string }[] {
  const lignes: { icone: NomIcone; libelle: string; valeur: string }[] = [];
  if (v.description) lignes.push({ icone: "info_outline_rounded", libelle: "Description", valeur: v.description });
  if (v.adresse) lignes.push({ icone: "location_on_outlined", libelle: "Adresse", valeur: v.adresse });
  if (v.ouverture || v.fermeture) {
    const horaires = v.ouverture && v.fermeture ? `${v.ouverture} - ${v.fermeture}` : (v.ouverture ?? v.fermeture ?? "");
    lignes.push({ icone: "access_time_rounded", libelle: "Horaires d'ouverture", valeur: horaires });
  }
  return lignes;
}

/** En-tête déplié : dégradé primaire → turquoise, logo en fond assombri, nom et pastille de certification. */
function EnTete({ vitrine: v, retour }: { vitrine: Vitrine; retour: string }) {
  return (
    <header id="entete-vitrine" className="relative h-[calc(200px+env(safe-area-inset-top))] overflow-hidden bg-linear-to-br from-primaire to-secondaire">
      {v.logo && (
        <>
          {/* Logo publié par la boutique, parfois hors du stockage Supabase : hors optimiseur. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={v.logo} alt="" className="entree-vitrine-fond absolute inset-0 h-full w-full object-cover" />
          <span className="absolute inset-0 bg-linear-to-b from-black/35 to-black/65" />
        </>
      )}
      <LienRetour
        href={retour}
        aria-label="Retour"
        className="absolute left-1 z-10 flex h-12 w-12 items-center justify-center rounded-full text-white hover:bg-white/10"
        style={{ top: "calc(env(safe-area-inset-top) + 4px)" }}
      >
        <Icone nom="arrow_back_ios_new_rounded" taille={20} />
      </LienRetour>
      <div className="entree-vitrine-texte absolute inset-x-4 bottom-4 top-[calc(env(safe-area-inset-top)+40px)] flex flex-col items-center justify-center text-center">
        <h1 className="line-clamp-2 text-ewg-xxl font-extrabold text-white">{v.nom}</h1>
        {v.certifiee && (
          <span className="mt-1.5 inline-flex items-center gap-1 rounded-full bg-white/20 px-2.5 py-1 text-ewg-xs font-bold text-white">
            <Icone nom="verified_rounded" taille={14} />
            Boutique Certifiée
          </span>
        )}
      </div>
    </header>
  );
}

function Squelette() {
  return (
    <div aria-busy="true" aria-label="Chargement de la boutique">
      <div className="shimmer h-[calc(200px+env(safe-area-inset-top))] bg-linear-to-br from-primaire to-secondaire" />
      <div className="mx-auto max-w-3xl space-y-4 px-4 pt-4">
        <div className="shimmer h-28 rounded-[14px] bg-white" />
        <div className="shimmer h-12 rounded-xl bg-white" />
        <GrilleSquelette />
      </div>
    </div>
  );
}
