"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { EntreeCarte } from "@/components/animations/EntreeCarte";
import { EnTeteTache } from "@/components/coquille/EnTeteTache";
import { Confirmation } from "@/components/ui/Confirmation";
import { ListeVide } from "@/components/ui/EtatsListe";
import { Icone } from "@/components/ui/Icone";
import { afficherToast } from "@/components/ui/Toast";
import { formatFcfa } from "@/lib/format";
import { reconcilierPanier } from "@/lib/paiement/enAttente";
import { synchroniserPanier } from "@/lib/panier/synchro";
import { useEstHydrate } from "@/lib/useEstHydrate";
import { useAuthStore } from "@/stores/authStore";
import { cleLigne, usePanierStore, type LignePanier } from "@/stores/panierStore";

/**
 * `CartPage` d'ewg : barre bleue « Mon panier » + « Vider », carte « Tout
 * sélectionner », lignes blanches arrondies 16 (case, vignette 64, nom, variante,
 * prix turquoise foncé, sélecteur de quantité), pied blanc arrondi 24 avec le
 * total et « Commander ».
 */
export function ContenuPanier() {
  const router = useRouter();
  const hydrate = useEstHydrate();
  const lignes = usePanierStore((s) => s.lignes);
  const etatSession = useAuthStore((s) => s.etat);
  const [synchroEnCours, setSynchroEnCours] = useState(true);
  const [confirmerVider, setConfirmerVider] = useState(false);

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
        afficherToast(
          resultat.changements.length === 1
            ? resultat.changements[0]
            : `Votre panier a été mis à jour : ${resultat.changements.length} articles ont changé de prix ou de disponibilité.`,
        );
      }
      setSynchroEnCours(false);
    })();
    return () => {
      annule = true;
    };
  }, []);

  const selection = lignes.filter((l) => l.selectionnee);
  const total = selection.reduce((t, l) => t + l.prix * l.quantite, 0);
  const nbArticles = selection.reduce((n, l) => n + l.quantite, 0);
  const toutCoche = lignes.length > 0 && selection.length === lignes.length;

  function commander() {
    if (selection.length === 0) return afficherToast("Sélectionnez au moins un article à payer");
    if (etatSession === "deconnecte") router.push("/login?suite=/commande");
    else router.push("/commande", { transitionTypes: ["nav-avant"] });
  }

  const actions =
    hydrate && lignes.length > 0 ? (
      <button type="button" onClick={() => setConfirmerVider(true)} className="mr-2 flex items-center gap-1 rounded-lg px-2 py-2 text-ewg-base font-semibold text-white">
        <Icone nom="delete_sweep_outlined" taille={20} />
        Vider
      </button>
    ) : null;

  return (
    <>
      <EnTeteTache titre="Mon panier" retour="/" actions={actions} />

      {!hydrate ? (
        <PanierSquelette />
      ) : lignes.length === 0 ? (
        <main className="flex flex-1 items-center justify-center">
          <ListeVide titre="Votre panier est vide" icone="shopping_cart_outlined" action={{ libelle: "Explorer", href: "/articles" }}>
            {"Parcourez nos produits et ajoutez\nvos articles préférés."}
          </ListeVide>
        </main>
      ) : (
        <>
          <main className="mx-auto w-full max-w-3xl flex-1 px-4 pt-3" style={{ paddingBottom: "calc(env(safe-area-inset-bottom) + 120px)" }}>
            <label className="flex cursor-pointer items-center gap-1 rounded-2xl bg-white py-0.5 pl-1.5 pr-3.5 shadow-carte">
              <Case
                coche={toutCoche}
                onChange={() => usePanierStore.getState().remplacer(lignes.map((l) => ({ ...l, selectionnee: !toutCoche })))}
                libelle="Tout sélectionner"
              />
              <span className="flex-1 text-ewg-base font-semibold text-primaire">Tout sélectionner</span>
              <span className="text-ewg-md font-semibold text-secondaire-fonce">
                {selection.length}/{lignes.length}
              </span>
            </label>
            <ul className="mt-3 space-y-3">
              {lignes.map((l, i) => (
                <li key={cleLigne(l)}>
                  <EntreeCarte rang={i}>
                    <Ligne ligne={l} />
                  </EntreeCarte>
                </li>
              ))}
            </ul>
          </main>

          <footer
            className="fixed inset-x-0 bottom-0 z-30 rounded-t-3xl bg-white px-4 pt-3.5 shadow-[0_-4px_20px_rgb(24_51_86/0.1)]"
            style={{ paddingBottom: "calc(env(safe-area-inset-bottom) + 16px)" }}
          >
            <div className="mx-auto flex max-w-3xl items-center gap-4">
              <div className="min-w-0 flex-1">
                <p className="text-ewg-xs font-medium tracking-[0.2px] text-texte-secondaire">
                  {nbArticles > 0 ? `Total · ${nbArticles} article${nbArticles > 1 ? "s" : ""}` : "Aucun article sélectionné"}
                </p>
                <p className={`prix-total mt-0.5 ${nbArticles > 0 ? "text-primaire" : "text-primaire/30"}`}>{formatFcfa(total)}</p>
              </div>
              <button
                type="button"
                onClick={commander}
                disabled={synchroEnCours}
                className="flex items-center gap-1.5 rounded-2xl bg-primaire px-5.5 py-3.5 text-ewg-base font-semibold tracking-[0.2px] text-white transition-transform active:scale-[0.97] disabled:bg-primaire/40"
              >
                {synchroEnCours ? "Vérification…" : "Commander"}
                <Icone nom="arrow_forward_rounded" taille={18} />
              </button>
            </div>
          </footer>
        </>
      )}

      {confirmerVider && (
        <Confirmation
          titre="Vider le panier"
          texte="Supprimer tous les articles du panier ?"
          action="Vider"
          onAnnuler={() => setConfirmerVider(false)}
          onConfirmer={() => {
            usePanierStore.getState().remplacer([]);
            setConfirmerVider(false);
          }}
        />
      )}
    </>
  );
}

/** Case à cocher d'ewg : arrondi 6, cochée en turquoise foncé. */
function Case({ coche, onChange, libelle }: { coche: boolean; onChange: () => void; libelle: string }) {
  return (
    <span className="flex h-11 w-10 shrink-0 items-center justify-center">
      <input
        type="checkbox"
        checked={coche}
        onChange={onChange}
        aria-label={libelle}
        className="h-4.5 w-4.5 appearance-none rounded-md border-2 border-texte-secondaire bg-white bg-center bg-no-repeat checked:border-secondaire-fonce checked:bg-secondaire-fonce checked:bg-[url('data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%2024%2024%22%20fill%3D%22white%22%3E%3Cpath%20d%3D%22M9%2016.2L4.8%2012l-1.4%201.4L9%2019%2021%207l-1.4-1.4L9%2016.2z%22%2F%3E%3C%2Fsvg%3E')]"
      />
    </span>
  );
}

function Ligne({ ligne: l }: { ligne: LignePanier }) {
  const { changerQuantite, retirer, basculerSelection } = usePanierStore.getState();
  const cle = cleLigne(l);
  return (
    <article className="flex items-center rounded-2xl bg-white py-2.5 pl-1 pr-2.5 shadow-carte">
      <Case coche={l.selectionnee} onChange={() => basculerSelection(cle)} libelle={`Inclure « ${l.nom} » dans la commande`} />
      <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-primaire/5">
        {l.image && <Image src={l.image} alt="" fill sizes="64px" className="object-cover" />}
      </div>
      <div className="ml-2.5 min-w-0 flex-1">
        <p className="truncate text-ewg-base font-semibold leading-[1.2] text-primaire">{l.nom || "Article"}</p>
        {l.libelleVariation && <p className="mt-0.75 truncate text-ewg-sm tracking-[0.2px] text-texte-secondaire">{l.libelleVariation}</p>}
        <p className="mt-1.25 flex items-baseline gap-1.5">
          <span className="min-w-0 prix-carte truncate text-secondaire-fonce">{formatFcfa(l.prix * l.quantite)}</span>
          {l.quantite > 1 && (
            <span className="min-w-0 truncate text-ewg-xs font-medium tracking-[0.2px] text-texte-tertiaire">
              {formatFcfa(l.prix)} × {l.quantite}
            </span>
          )}
        </p>
        <div className="mt-2 flex items-center justify-between">
          <div role="group" aria-label={`Quantité de « ${l.nom} »`} className="flex h-8 items-center rounded-xl border border-bordure bg-surface">
            <button
              type="button"
              aria-label="Diminuer la quantité"
              disabled={l.quantite <= 1}
              onClick={() => changerQuantite(cle, l.quantite - 1)}
              className="flex h-8 w-8 items-center justify-center text-primaire disabled:text-primaire/25"
            >
              <Icone nom="remove" taille={16} />
            </button>
            <span className="px-2 text-ewg-base font-bold tabular-nums text-primaire">{l.quantite}</span>
            <button
              type="button"
              aria-label="Augmenter la quantité"
              disabled={l.quantite >= l.stockMax}
              onClick={() => changerQuantite(cle, l.quantite + 1)}
              className="flex h-8 w-8 items-center justify-center text-primaire disabled:text-primaire/25"
            >
              <Icone nom="add" taille={16} />
            </button>
          </div>
          <button
            type="button"
            onClick={() => {
              retirer(cle);
              afficherToast(`${l.nom || "Article"} retiré du panier`);
            }}
            aria-label={`Retirer « ${l.nom} » du panier`}
            className="flex h-11 w-11 items-center justify-center rounded-full text-erreur/80 hover:bg-erreur/8"
          >
            <Icone nom="delete_rounded" taille={22} />
          </button>
        </div>
        {l.quantite >= l.stockMax && (
          <p className="mt-1 text-ewg-xs font-medium text-attention">
            {l.stockMax === 1 ? "Dernier exemplaire disponible" : `Stock disponible : ${l.stockMax} au maximum`}
          </p>
        )}
      </div>
    </article>
  );
}

function PanierSquelette() {
  return (
    <main className="mx-auto w-full max-w-3xl space-y-3 px-4 pt-3" aria-busy="true">
      {[0, 1].map((i) => (
        <div key={i} className="shimmer h-28 rounded-2xl bg-white shadow-carte" />
      ))}
    </main>
  );
}
