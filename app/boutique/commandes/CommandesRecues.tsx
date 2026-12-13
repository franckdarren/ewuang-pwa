"use client";

import { useState } from "react";
import { EntreeCarte } from "@/components/animations/EntreeCarte";
import { FeuilleBas } from "@/components/ui/FeuilleBas";
import { Icone } from "@/components/ui/Icone";
import { ListeErreur, ListeVide, PastilleStatut } from "@/components/ui/EtatsListe";
import { lirePageCommandesBoutique, type CommandeBoutique } from "@/lib/boutique/types";
import { formatJour } from "@/lib/dates";
import { formatFcfa } from "@/lib/format";
import { classesStatut, iconeStatut, statutRemise } from "@/lib/statuts";
import { useApi } from "@/lib/useApi";
import { CarteCommandeBoutique } from "./CarteCommandeBoutique";

/**
 * Filtres de `CommandeListPage` d'ewg, sur les vrais statuts de l'enum
 * `commandes_statut` : ewg filtre sur des familles (« Expédiées ») qu'aucun
 * statut réel ne porte, si bien qu'une commande prête ou en livraison n'y
 * apparaissait que sous « Toutes ». Le filtre est fait par le serveur.
 */
export const FILTRES = {
  toutes: { libelle: "Toutes", statut: null },
  preparation: { libelle: "À préparer", statut: "En préparation" },
  pretes: { libelle: "Prêtes", statut: "Prête pour livraison" },
  livraison: { libelle: "En livraison", statut: "En cours de livraison" },
  livrees: { libelle: "Livrées", statut: "Livrée" },
  annulees: { libelle: "Annulées", statut: "Annulée" },
} as const;
export type CleFiltre = keyof typeof FILTRES;

const totalCommande = (c: CommandeBoutique) => c.lignes.reduce((t, l) => t + l.prixUnitaire * l.quantite, 0);

/**
 * `CommandeListPage` d'ewg : puces de filtre, cartes (numéro, pastille de
 * statut, date, montant, chevron) ; un toucher ouvre le détail.
 */
export function CommandesRecues({ filtreInitial }: { filtreInitial: CleFiltre }) {
  const [filtre, setFiltre] = useState<CleFiltre>(filtreInitial);
  const [page, setPage] = useState(1);
  const [ouverte, setOuverte] = useState<string | null>(null);
  const statut = FILTRES[filtre].statut;
  const r = useApi(
    `/commandes/boutique?page=${page}&limit=20${statut ? `&statut=${encodeURIComponent(statut)}` : ""}`,
    lirePageCommandesBoutique,
  );
  // La fiche relit la commande dans la page chargée : elle suit les changements de statut.
  const detail = r.etat === "ok" ? (r.donnees.commandes.find((c) => c.id === ouverte) ?? null) : null;

  function choisir(f: CleFiltre) {
    setFiltre(f);
    setPage(1);
    // L'URL suit le filtre : un retour arrière ou un partage retombe au même endroit.
    window.history.replaceState(null, "", `/boutique/commandes?statut=${f}`);
  }

  return (
    <>
      <nav aria-label="Filtrer par statut" className="-mx-4 -mt-1 flex gap-2 overflow-x-auto px-4 pb-3 scrollbar-none">
        {(Object.keys(FILTRES) as CleFiltre[]).map((f) => {
          const actif = f === filtre;
          return (
            <button
              key={f}
              type="button"
              aria-pressed={actif}
              onClick={() => choisir(f)}
              className={`flex min-h-11 shrink-0 items-center rounded-[20px] border px-3.5 py-2 text-ewg-sm font-semibold transition-colors duration-200 ${
                actif ? "border-primaire bg-primaire text-white" : "border-primaire/15 bg-white text-primaire"
              }`}
            >
              {FILTRES[f].libelle}
            </button>
          );
        })}
      </nav>

      {r.etat === "chargement" && (
        <div className="space-y-2.5" aria-busy="true" aria-label="Chargement">
          {[0, 1, 2, 3, 4].map((i) => (
            <div key={i} className="shimmer h-19 rounded-xl bg-white shadow-carte" />
          ))}
        </div>
      )}
      {r.etat === "erreur" && <ListeErreur message={r.message} onReessayer={r.recharger} />}
      {r.etat === "ok" && r.donnees.commandes.length === 0 && filtre === "toutes" && (
        <ListeVide titre="Aucune commande" icone="receipt_long_outlined">
          Vos commandes apparaîtront ici.
        </ListeVide>
      )}
      {r.etat === "ok" && r.donnees.commandes.length === 0 && filtre !== "toutes" && (
        <div className="fondu-phase flex flex-col items-center px-8 py-8 text-center">
          <span className="flex h-22 w-22 items-center justify-center rounded-full bg-secondaire/8 text-secondaire/70">
            <Icone nom="filter_alt_off_outlined" taille={40} />
          </span>
          <p className="mt-5 text-ewg-lg font-bold text-primaire">Aucune commande dans ce statut</p>
          <button type="button" onClick={() => choisir("toutes")} className="mt-7 rounded-[14px] bg-primaire px-6 py-3.5 text-ewg-base font-semibold text-white">
            Voir toutes les commandes
          </button>
        </div>
      )}
      {r.etat === "ok" && r.donnees.commandes.length > 0 && (
        <ul className="fondu-phase space-y-2.5">
          {r.donnees.commandes.map((c, i) => (
            <li key={c.id}>
              <EntreeCarte rang={i}>
                <CarteListe commande={c} onOuvrir={() => setOuverte(c.id)} />
              </EntreeCarte>
            </li>
          ))}
        </ul>
      )}

      {r.etat === "ok" && r.donnees.totalPages > 1 && (
        <nav aria-label="Pagination" className="flex items-center justify-between pt-4">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => setPage((p) => p - 1)}
            className="min-h-11 rounded-[14px] border border-primaire/15 bg-white px-4 text-ewg-base font-semibold text-primaire disabled:opacity-40"
          >
            Plus récentes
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
            Plus anciennes
          </button>
        </nav>
      )}
      {r.etat === "ok" && r.donnees.totalPages <= 1 && r.donnees.commandes.length > 0 && (
        <p className="py-5 text-center text-ewg-xs text-texte-secondaire">
          {r.donnees.commandes.length} commande{r.donnees.commandes.length > 1 ? "s" : ""} au total
        </p>
      )}

      <FeuilleBas ouverte={detail !== null} onFermer={() => setOuverte(null)} titre="Détail commande">
        {detail && <CarteCommandeBoutique commande={detail} onChange={r.recharger} />}
      </FeuilleBas>
    </>
  );
}

/** `_buildCarte`. */
function CarteListe({ commande: c, onOuvrir }: { commande: CommandeBoutique; onOuvrir: () => void }) {
  const libelle = statutRemise(c.statut, !c.livrable);
  return (
    <button type="button" onClick={onOuvrir} className="flex w-full items-center rounded-xl bg-white text-left shadow-carte active:bg-primaire/3">
      <span className="min-w-0 flex-1 py-3 pl-4 pr-2">
        <span className="flex items-center gap-1.5">
          <span className="min-w-0 flex-1 truncate text-ewg-lg font-semibold text-primaire">{c.numero}</span>
          <PastilleStatut libelle={libelle} classes={classesStatut(c.statut)} icone={iconeStatut(c.statut)} />
        </span>
        <span className="mt-1.5 flex items-center justify-between gap-1.5">
          <span className="flex min-w-0 items-center gap-1 text-ewg-xs text-texte-secondaire">
            <Icone nom="event_outlined" taille={13} className="shrink-0" />
            <span className="min-w-0 truncate">{formatJour(c.creeLe)}</span>
          </span>
          <span className="prix-carte shrink-0 text-primaire">{formatFcfa(totalCommande(c))}</span>
        </span>
      </span>
      <Icone nom="chevron_right_rounded" taille={24} className="mr-2 shrink-0 text-texte-secondaire" />
    </button>
  );
}
