"use client";

import { useState } from "react";
import { ListeChargement, ListeErreur } from "@/components/ui/EtatsListe";
import { lireListe, lireNombre, lireObjet, lireTexte } from "@/lib/catalogue/types";
import { formatFcfa } from "@/lib/format";
import { useApi } from "@/lib/useApi";

/**
 * Statistiques de vente (`/analytics/vendeur/*`). Le chiffre d'affaires est le
 * prix de vente des commandes payées, celui de la boutique. Volontairement
 * sans graphique : quelques chiffres et un classement disent l'essentiel, sans
 * embarquer une bibliothèque de graphiques sur un réseau mobile.
 */

const PERIODES = { week: "7 jours", month: "Ce mois", year: "Cette année", all: "Depuis le début" } as const;
type Periode = keyof typeof PERIODES;

interface Ventes {
  commandes: number;
  livrees: number;
  enCours: number;
  annulees: number;
  chiffreAffaires: number;
  panierMoyen: number;
}

function lireVentes(v: unknown): Ventes {
  const s = lireObjet(lireObjet(v).stats);
  const r = lireObjet(s.resume);
  const f = lireObjet(s.finances);
  return {
    commandes: lireNombre(r.total_commandes),
    livrees: lireNombre(r.commandes_livrees),
    enCours: lireNombre(r.commandes_en_cours),
    annulees: lireNombre(r.commandes_annulees),
    chiffreAffaires: lireNombre(f.chiffre_affaires),
    panierMoyen: lireNombre(f.panier_moyen),
  };
}

interface TopArticle {
  id: string;
  nom: string;
  vendus: number;
  revenu: number;
}

function lireTop(v: unknown): TopArticle[] {
  return lireListe(lireObjet(lireObjet(v).stats).top_10)
    .map((x) => {
      const a = lireObjet(x);
      const id = lireTexte(a.id);
      return id ? { id, nom: lireTexte(a.nom) ?? "", vendus: lireNombre(a.quantite_vendue), revenu: lireNombre(a.revenu_genere) } : null;
    })
    .filter((a): a is TopArticle => a !== null && a.vendus > 0);
}

export function Statistiques() {
  const [periode, setPeriode] = useState<Periode>("month");
  const ventes = useApi(`/analytics/vendeur/ventes?periode=${periode}`, lireVentes);
  const top = useApi(`/analytics/vendeur/articles?periode=${periode}`, lireTop);

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-bold text-primaire">Statistiques</h1>
      <div role="tablist" aria-label="Période" className="-mx-4 flex gap-2 overflow-x-auto px-4 scrollbar-none">
        {(Object.keys(PERIODES) as Periode[]).map((p) => (
          <button
            key={p}
            type="button"
            role="tab"
            aria-selected={p === periode}
            onClick={() => setPeriode(p)}
            className={`shrink-0 rounded-full px-4 py-2 text-sm font-semibold ring-1 ${
              p === periode ? "bg-primaire text-white ring-primaire" : "bg-white text-primaire ring-bordure"
            }`}
          >
            {PERIODES[p]}
          </button>
        ))}
      </div>

      {ventes.etat === "chargement" && <ListeChargement lignes={2} />}
      {ventes.etat === "erreur" && <ListeErreur message={ventes.message} onReessayer={ventes.recharger} />}
      {ventes.etat === "ok" && (
        <>
          <section className="rounded-2xl bg-primaire p-5 text-white">
            <p className="text-sm text-white/80">Chiffre d&apos;affaires</p>
            <p className="text-3xl font-bold tabular-nums">{formatFcfa(ventes.donnees.chiffreAffaires)}</p>
            <p className="mt-1 text-sm text-white/80">Panier moyen : {formatFcfa(ventes.donnees.panierMoyen)}</p>
          </section>
          <dl className="grid grid-cols-2 gap-3">
            {[
              ["Commandes", ventes.donnees.commandes],
              ["Livrées", ventes.donnees.livrees],
              ["En cours", ventes.donnees.enCours],
              ["Annulées", ventes.donnees.annulees],
            ].map(([libelle, n]) => (
              <div key={libelle} className="rounded-2xl bg-white p-4 ring-1 ring-bordure">
                <dt className="text-sm text-texte-secondaire">{libelle}</dt>
                <dd className="text-2xl font-bold tabular-nums text-primaire">{n}</dd>
              </div>
            ))}
          </dl>
        </>
      )}

      <section>
        <h2 className="mb-2 font-semibold text-primaire">Meilleures ventes</h2>
        {top.etat === "chargement" && <ListeChargement lignes={2} />}
        {top.etat === "erreur" && <ListeErreur message={top.message} onReessayer={top.recharger} />}
        {top.etat === "ok" && top.donnees.length === 0 && (
          <p className="rounded-2xl bg-white p-6 text-center text-sm text-texte-secondaire ring-1 ring-bordure">Aucune vente sur cette période.</p>
        )}
        {top.etat === "ok" && top.donnees.length > 0 && (
          <ol className="divide-y divide-bordure overflow-hidden rounded-2xl bg-white ring-1 ring-bordure">
            {top.donnees.map((a, i) => (
              <li key={a.id} className="flex items-center gap-3 px-4 py-3 text-sm">
                <span className="w-5 font-bold text-texte-secondaire tabular-nums">{i + 1}</span>
                <span className="min-w-0 flex-1 truncate">{a.nom}</span>
                <span className="text-right tabular-nums">
                  <span className="block font-semibold">{a.vendus} vendus</span>
                  <span className="text-xs text-texte-secondaire">{formatFcfa(a.revenu)}</span>
                </span>
              </li>
            ))}
          </ol>
        )}
      </section>
    </div>
  );
}
