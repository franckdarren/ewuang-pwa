"use client";

import Link from "next/link";
import { useState } from "react";
import { ListeChargement, ListeErreur, ListeVide, PastilleStatut } from "@/components/ui/EtatsListe";
import { lirePageCommandes, type GroupeCommande } from "@/lib/commandes/types";
import { formatJour } from "@/lib/dates";
import { formatFcfa } from "@/lib/format";
import { classesStatut, statutRemise } from "@/lib/statuts";
import { useApi } from "@/lib/useApi";
import { CarteSousCommande } from "./CarteSousCommande";

export function ListeCommandes() {
  const [page, setPage] = useState(1);
  const r = useApi(`/commandes/user?page=${page}&limit=10`, lirePageCommandes);

  return (
    <main className="mx-auto w-full max-w-3xl flex-1 space-y-3 px-4 py-4">
      {r.etat === "chargement" && <ListeChargement />}
      {r.etat === "erreur" && <ListeErreur message={r.message} onReessayer={r.recharger} />}
      {r.etat === "ok" && r.donnees.groupes.length === 0 && (
        <ListeVide titre="Aucune commande pour le moment">
          <Link href="/articles" className="font-semibold text-primaire underline">
            Découvrir les articles
          </Link>
        </ListeVide>
      )}
      {r.etat === "ok" &&
        r.donnees.groupes.map((g, i) => <CarteGroupe key={g.id} groupe={g} ouvert={page === 1 && i === 0} />)}
      {r.etat === "ok" && r.donnees.totalPages > 1 && (
        <nav aria-label="Pagination" className="flex items-center justify-between pt-2">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => setPage((p) => p - 1)}
            className="rounded-xl px-4 py-2.5 font-semibold text-primaire ring-1 ring-bordure disabled:opacity-40"
          >
            ← Précédentes
          </button>
          <span className="text-sm text-texte-secondaire">
            {page} / {r.donnees.totalPages}
          </span>
          <button
            type="button"
            disabled={page >= r.donnees.totalPages}
            onClick={() => setPage((p) => p + 1)}
            className="rounded-xl px-4 py-2.5 font-semibold text-primaire ring-1 ring-bordure disabled:opacity-40"
          >
            Suivantes →
          </button>
        </nav>
      )}
    </main>
  );
}

/** Un panier payé : en-tête résumé, sous-commandes dépliables (la plus récente ouverte). */
function CarteGroupe({ groupe, ouvert }: { groupe: GroupeCommande; ouvert: boolean }) {
  const toutEnRetrait = groupe.sousCommandes.length > 0 && groupe.sousCommandes.every((s) => !s.livrable);
  const statut = statutRemise(groupe.statut, toutEnRetrait);
  const nbArticles = groupe.sousCommandes.reduce((n, s) => n + s.lignes.reduce((m, l) => m + l.quantite, 0), 0);

  return (
    <details open={ouvert} className="group overflow-hidden rounded-2xl bg-white ring-1 ring-bordure">
      <summary className="flex cursor-pointer list-none items-start justify-between gap-3 p-4 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primaire [&::-webkit-details-marker]:hidden">
        <div className="min-w-0">
          <p className="font-semibold text-texte">Commande {groupe.numero}</p>
          <p className="text-xs text-texte-secondaire">
            {formatJour(groupe.creeLe)} · {nbArticles} article{nbArticles > 1 ? "s" : ""}
            {groupe.sousCommandes.length > 1 ? ` · ${groupe.sousCommandes.length} boutiques` : ""}
          </p>
          <p className="mt-1 font-bold text-primaire">{formatFcfa(groupe.total)}</p>
        </div>
        <div className="flex shrink-0 flex-col items-end gap-2">
          <PastilleStatut libelle={statut} classes={classesStatut(statut)} />
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            className="text-texte-secondaire transition-transform group-open:rotate-180"
            aria-hidden
          >
            <path d="M6 9l6 6 6-6" />
          </svg>
        </div>
      </summary>
      <div className="space-y-3 border-t border-bordure bg-surface/60 p-3">
        {groupe.sousCommandes.map((s) => (
          <CarteSousCommande key={s.id} sous={s} />
        ))}
      </div>
    </details>
  );
}
