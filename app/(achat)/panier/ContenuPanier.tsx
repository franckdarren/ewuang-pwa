"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Bouton } from "@/components/ui/Bouton";
import { SelecteurQuantite } from "@/components/ui/SelecteurQuantite";
import { formatFcfa } from "@/lib/format";
import { reconcilierPanier } from "@/lib/paiement/enAttente";
import { synchroniserPanier } from "@/lib/panier/synchro";
import { useEstHydrate } from "@/lib/useEstHydrate";
import { useAuthStore } from "@/stores/authStore";
import { cleLigne, usePanierStore, type LignePanier } from "@/stores/panierStore";

export function ContenuPanier() {
  const router = useRouter();
  const hydrate = useEstHydrate();
  const lignes = usePanierStore((s) => s.lignes);
  const { changerQuantite, retirer, basculerSelection } = usePanierStore.getState();
  const etatSession = useAuthStore((s) => s.etat);
  const [changements, setChangements] = useState<string[]>([]);
  const [synchroEnCours, setSynchroEnCours] = useState(true);

  // À l'ouverture : 1) retirer les articles d'un paiement validé entre-temps,
  // 2) réaligner prix et stock sur le serveur. Silencieux si rien ne change.
  useEffect(() => {
    let annule = false;
    (async () => {
      await reconcilierPanier();
      const resultat = await synchroniserPanier(usePanierStore.getState().lignes);
      if (annule) return;
      if (resultat && resultat.changements.length > 0) {
        usePanierStore.getState().remplacer(resultat.lignes);
        setChangements(resultat.changements);
      }
      setSynchroEnCours(false);
    })();
    return () => {
      annule = true;
    };
  }, []);

  if (!hydrate) return <PanierSquelette />;

  if (lignes.length === 0) {
    return (
      <main className="flex flex-1 flex-col items-center justify-center gap-3 px-6 text-center">
        <p className="text-lg font-semibold text-primaire">Votre panier est vide</p>
        <p className="max-w-xs text-sm text-texte-secondaire">Parcourez le catalogue et ajoutez vos coups de cœur.</p>
        <Link href="/articles" className="mt-2 rounded-xl bg-primaire px-5 py-3 font-semibold text-white">
          Voir les articles
        </Link>
      </main>
    );
  }

  const selection = lignes.filter((l) => l.selectionnee);
  const sousTotal = selection.reduce((t, l) => t + l.prix * l.quantite, 0);

  function commander() {
    // Session encore en cours de restauration : /commande attend et redirige
    // vers la connexion seulement si elle s'avère absente.
    if (etatSession === "deconnecte") router.push("/login?suite=/commande");
    else router.push("/commande");
  }

  return (
    <>
      <main className="mx-auto w-full max-w-3xl flex-1 space-y-3 px-4 py-4">
        {changements.length > 0 && (
          <div role="status" className="rounded-2xl bg-tertiaire/30 p-4 text-sm text-texte">
            <p className="mb-1 font-semibold">Votre panier a été mis à jour</p>
            <ul className="list-disc space-y-1 pl-5">
              {changements.map((c) => (
                <li key={c}>{c}</li>
              ))}
            </ul>
          </div>
        )}
        <ul className="space-y-3">
          {lignes.map((l) => (
            <Ligne
              key={cleLigne(l)}
              ligne={l}
              onQuantite={(q) => changerQuantite(cleLigne(l), q)}
              onRetirer={() => retirer(cleLigne(l))}
              onSelection={() => basculerSelection(cleLigne(l))}
            />
          ))}
        </ul>
      </main>

      <footer
        className="sticky bottom-0 border-t border-bordure bg-white px-4 pt-3"
        style={{ paddingBottom: "calc(env(safe-area-inset-bottom) + 0.75rem)" }}
      >
        <div className="mx-auto max-w-3xl space-y-3">
          <div className="flex items-baseline justify-between">
            <span className="text-sm text-texte-secondaire">
              Sous-total ({selection.reduce((n, l) => n + l.quantite, 0)} article
              {selection.reduce((n, l) => n + l.quantite, 0) > 1 ? "s" : ""})
            </span>
            <span className="text-xl font-bold text-primaire">{formatFcfa(sousTotal)}</span>
          </div>
          <Bouton onClick={commander} disabled={selection.length === 0 || synchroEnCours}>
            {synchroEnCours ? "Vérification des prix…" : "Commander"}
          </Bouton>
          <p className="text-center text-xs text-texte-secondaire">
            Livraison et frais Mobile Money calculés à l&apos;étape suivante.
          </p>
        </div>
      </footer>
    </>
  );
}

type PropsLigne = {
  ligne: LignePanier;
  onQuantite: (q: number) => void;
  onRetirer: () => void;
  onSelection: () => void;
};

function Ligne({ ligne, onQuantite, onRetirer, onSelection }: PropsLigne) {
  return (
    <li className={`flex gap-3 rounded-2xl bg-white p-3 ring-1 ring-bordure ${ligne.selectionnee ? "" : "opacity-60"}`}>
      <label className="flex items-start pt-1">
        <span className="sr-only">Inclure « {ligne.nom} » dans la commande</span>
        <input type="checkbox" checked={ligne.selectionnee} onChange={onSelection} className="h-5 w-5 accent-primaire" />
      </label>
      <Link href={`/article/${ligne.articleId}`} className="relative h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-surface">
        {ligne.image && <Image src={ligne.image} alt="" fill sizes="80px" className="object-cover" />}
      </Link>
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <p className="line-clamp-2 text-sm font-medium text-texte">{ligne.nom}</p>
        {ligne.libelleVariation && <p className="text-xs text-texte-secondaire">{ligne.libelleVariation}</p>}
        <p className="text-xs text-texte-secondaire">{ligne.boutiqueNom}</p>
        <div className="mt-1 flex flex-wrap items-center justify-between gap-2">
          <span className="font-bold text-primaire">{formatFcfa(ligne.prix * ligne.quantite)}</span>
          <div className="flex items-center gap-1">
            <SelecteurQuantite
              valeur={ligne.quantite}
              max={ligne.stockMax}
              onChange={onQuantite}
              libelle={`Quantité de « ${ligne.nom} »`}
            />
            <button
              type="button"
              onClick={onRetirer}
              aria-label={`Retirer « ${ligne.nom} » du panier`}
              className="flex h-11 w-11 items-center justify-center rounded-xl text-texte-secondaire hover:bg-erreur/10 hover:text-erreur focus-visible:outline-2 focus-visible:outline-primaire"
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
                <path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" />
              </svg>
            </button>
          </div>
        </div>
      </div>
    </li>
  );
}

function PanierSquelette() {
  return (
    <main className="mx-auto w-full max-w-3xl space-y-3 px-4 py-4" aria-busy="true">
      {[0, 1].map((i) => (
        <div key={i} className="h-28 animate-pulse rounded-2xl bg-white ring-1 ring-bordure motion-reduce:animate-none" />
      ))}
    </main>
  );
}
