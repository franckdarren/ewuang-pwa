"use client";

import { useState } from "react";
import { EntreeCarte } from "@/components/animations/EntreeCarte";
import { Icone } from "@/components/ui/Icone";
import { FeuilleBas } from "@/components/ui/FeuilleBas";
import { ListeChargement, ListeErreur, ListeVide, PastilleStatut } from "@/components/ui/EtatsListe";
import { lirePageCommandes, type GroupeCommande } from "@/lib/commandes/types";
import { formatJourHeure } from "@/lib/dates";
import { formatFcfa } from "@/lib/format";
import { classesStatut, iconeStatut, statutRemise } from "@/lib/statuts";
import { useApi } from "@/lib/useApi";
import { CarteSousCommande } from "./CarteSousCommande";

/** Les puces de `MesCommandesPage`, dans le même ordre (`null` = « Toutes »). */
const STATUTS = [null, "En attente", "En préparation", "Prête pour livraison", "En cours de livraison", "Livrée", "Annulée"] as const;

function toutEnRetrait(g: GroupeCommande): boolean {
  return g.sousCommandes.length > 0 && g.sousCommandes.every((s) => !s.livrable);
}

/**
 * `MesCommandesPage` d'ewg : barre de puces de statut, cartes blanches
 * (numéro + pastille, date, filet, total 18/800, résumé, étiquette
 * « Livraison », chevron) ; un toucher ouvre la fiche en feuille du bas.
 */
export function ListeCommandes() {
  const [statut, setStatut] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [ouverte, setOuverte] = useState<GroupeCommande | null>(null);
  const filtre = statut ? `&statut=${encodeURIComponent(statut)}` : "";
  const r = useApi(`/commandes/user?page=${page}&limit=10${filtre}`, lirePageCommandes);

  function choisir(s: string | null) {
    setStatut(s);
    setPage(1);
  }

  function fermer() {
    setOuverte(null);
    // Comme ewg : la liste se recharge à la fermeture de la fiche.
    r.recharger();
  }

  return (
    <>
      <nav aria-label="Filtrer par statut" className="mx-auto flex w-full max-w-3xl gap-2 overflow-x-auto px-4 pb-2 pt-3 scrollbar-none">
        {STATUTS.map((s) => {
          const actif = statut === s;
          return (
            <button
              key={s ?? "toutes"}
              type="button"
              aria-pressed={actif}
              onClick={() => choisir(s)}
              className={`flex min-h-11 shrink-0 items-center rounded-[20px] border px-3.5 py-2 text-ewg-sm font-semibold transition-colors duration-200 ${
                actif ? "border-primaire bg-primaire text-white" : "border-primaire/15 bg-white text-primaire"
              }`}
            >
              {s ?? "Toutes"}
            </button>
          );
        })}
      </nav>

      <main className="mx-auto w-full max-w-3xl flex-1 px-4 pb-6 pt-3">
        {r.etat === "chargement" && <ListeChargement />}
        {r.etat === "erreur" && <ListeErreur message={r.message} onReessayer={r.recharger} />}
        {r.etat === "ok" && r.donnees.groupes.length === 0 && (
          <ListeVide titre="Aucune commande" icone="receipt_long_outlined">
            {"Vos commandes apparaîtront ici\naprès votre premier achat."}
          </ListeVide>
        )}
        {r.etat === "ok" && (
          <div className="fondu-phase space-y-3">
            {r.donnees.groupes.map((g, i) => (
              <EntreeCarte key={g.id} rang={i}>
                <CarteGroupe groupe={g} onOuvrir={() => setOuverte(g)} />
              </EntreeCarte>
            ))}
          </div>
        )}
        {r.etat === "ok" && r.donnees.totalPages > 1 && (
          <nav aria-label="Pagination" className="flex items-center justify-between pt-4">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => p - 1)}
              className="min-h-11 rounded-[14px] border border-primaire/15 bg-white px-4 text-ewg-base font-semibold text-primaire disabled:opacity-40"
            >
              Précédentes
            </button>
            <span className="text-ewg-md text-texte-secondaire">
              {page} / {r.donnees.totalPages}
            </span>
            <button
              type="button"
              disabled={page >= r.donnees.totalPages}
              onClick={() => setPage((p) => p + 1)}
              className="min-h-11 rounded-[14px] border border-primaire/15 bg-white px-4 text-ewg-base font-semibold text-primaire disabled:opacity-40"
            >
              Suivantes
            </button>
          </nav>
        )}
      </main>

      <FeuilleBas ouverte={ouverte !== null} onFermer={fermer} titre={ouverte ? `Commande ${ouverte.numero}` : "Commande"}>
        {ouverte && <DetailGroupe groupe={ouverte} />}
      </FeuilleBas>
    </>
  );
}

/** `_buildGroupeCard`. */
function CarteGroupe({ groupe, onOuvrir }: { groupe: GroupeCommande; onOuvrir: () => void }) {
  const libelle = statutRemise(groupe.statut, toutEnRetrait(groupe));
  const nbArticles = groupe.sousCommandes.reduce((n, s) => n + s.lignes.length, 0);
  const livrable = groupe.sousCommandes.some((s) => s.livrable);
  const resume = [
    `${nbArticles} article${nbArticles > 1 ? "s" : ""}`,
    groupe.sousCommandes.length > 1 ? `${groupe.sousCommandes.length} boutiques` : null,
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <button
      type="button"
      onClick={onOuvrir}
      className="block w-full rounded-2xl border border-bordure bg-white p-3.5 text-left shadow-[0_3px_12px_rgb(24_51_86/0.05)] transition-colors active:bg-primaire/3"
    >
      <span className="flex items-center gap-2">
        <span className="min-w-0 flex-2 truncate text-ewg-base font-bold text-primaire">{groupe.numero}</span>
        <span className="flex min-w-0 flex-3 justify-end">
          <PastilleStatut libelle={libelle} classes={classesStatut(groupe.statut)} icone={iconeStatut(groupe.statut)} />
        </span>
      </span>
      {groupe.creeLe && <span className="mt-1.25 block truncate text-ewg-sm text-texte-tertiaire">{formatJourHeure(groupe.creeLe)}</span>}
      <span className="my-3 block h-px bg-bordure" />
      <span className="flex items-center">
        <span className="min-w-0 flex-1">
          <span className="block text-ewg-xs font-medium text-texte-tertiaire">Total</span>
          <span className="mt-0.5 block truncate text-ewg-xl font-extrabold text-primaire">{formatFcfa(groupe.total)}</span>
          <span className="mt-1 block truncate text-ewg-sm text-texte-secondaire">{resume}</span>
        </span>
        {livrable && (
          <span className="ml-2 flex items-center gap-1 rounded-lg bg-secondaire/18 px-2 py-1.25 text-ewg-xs font-semibold text-secondaire-fonce">
            <Icone nom="local_shipping_outlined" taille={13} />
            Livraison
          </span>
        )}
        <Icone nom="chevron_right_rounded" taille={22} className="ml-0.5 text-primaire/35" />
      </span>
    </button>
  );
}

/** Corps de `_showGroupeDetail` : date, carte du total, colis par boutique. */
function DetailGroupe({ groupe }: { groupe: GroupeCommande }) {
  const retrait = toutEnRetrait(groupe);
  const nb = groupe.sousCommandes.length;

  return (
    <>
      {groupe.creeLe && <p className="mt-3 text-ewg-md text-texte-secondaire/70">{formatJourHeure(groupe.creeLe)}</p>}

      <div className="mt-6 rounded-2xl bg-primaire p-4 text-white">
        <p className="flex items-center justify-between gap-3">
          <span className="text-ewg-md text-white/70">Total payé</span>
          <span className="min-w-0 truncate text-ewg-xxl font-extrabold">{formatFcfa(groupe.total)}</span>
        </p>
        {retrait ? (
          <p className="mt-1.5 flex items-center justify-between gap-3 text-ewg-sm">
            <span className="flex items-center gap-1.25 text-white/60">
              <Icone nom="storefront_outlined" taille={13} />
              Retrait en boutique
            </span>
            <span className="min-w-0 truncate font-semibold text-white/85">Sans frais de livraison</span>
          </p>
        ) : (
          groupe.fraisLivraison > 0 && (
            <p className="mt-1.5 flex items-center justify-between gap-3 text-ewg-sm">
              <span className="flex items-center gap-1.25 text-white/60">
                <Icone nom="local_shipping_outlined" taille={13} />
                dont livraison
              </span>
              <span className="min-w-0 truncate font-semibold text-white/85">{formatFcfa(groupe.fraisLivraison)}</span>
            </p>
          )
        )}
      </div>

      <p className="mt-5 mb-3 flex items-center gap-2 text-ewg-lg font-bold text-primaire">
        <Icone nom="storefront_outlined" taille={18} />
        {nb > 1 ? `${nb} colis (boutiques)` : "Détail de la commande"}
      </p>
      <div className="space-y-3">
        {groupe.sousCommandes.map((s, i) => (
          <CarteSousCommande key={s.id} sous={s} titreParDefaut={nb > 1 ? `Colis ${i + 1}` : "Articles"} ouvert={nb === 1} />
        ))}
      </div>
    </>
  );
}
