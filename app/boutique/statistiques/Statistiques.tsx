"use client";

import { useState } from "react";
import { Icone, type NomIcone } from "@/components/ui/Icone";
import { ListeErreur } from "@/components/ui/EtatsListe";
import { lireListe, lireNombre, lireObjet, lireTexte } from "@/lib/catalogue/types";
import { formatFcfa } from "@/lib/format";
import { useApi } from "@/lib/useApi";

/**
 * `AnalyticsPage` d'ewg (`/analytics/vendeur/ventes|revenus|articles`) :
 * période (Semaine, Mois, Année, Personnalisé), quatre cartes de synthèse,
 * évolution des revenus en barres, résumé du catalogue et top articles.
 * Les barres sont tracées en CSS : pas de bibliothèque de graphiques à
 * télécharger sur un réseau mobile.
 */

const PERIODES = { week: "Semaine", month: "Mois", year: "Année" } as const;
type Periode = keyof typeof PERIODES | "custom";

const lireVentes = (v: unknown) => {
  const s = lireObjet(lireObjet(v).stats);
  const r = lireObjet(s.resume);
  const f = lireObjet(s.finances);
  return {
    commandes: lireNombre(r.total_commandes),
    livrees: lireNombre(r.commandes_livrees),
    chiffreAffaires: lireNombre(f.chiffre_affaires),
    panierMoyen: lireNombre(f.panier_moyen),
  };
};

type Point = { date: string; revenu: number };
const lireRevenus = (v: unknown) => {
  const s = lireObjet(lireObjet(v).stats);
  return {
    total: lireNombre(s.total_revenu),
    evolution: lireListe(s.evolution)
      .map((x): Point => ({ date: lireTexte(lireObjet(x).date) ?? "", revenu: lireNombre(lireObjet(x).revenu) }))
      .filter((p) => p.date)
      .sort((a, b) => a.date.localeCompare(b.date)),
  };
};

type TopArticle = { id: string; nom: string; vendus: number; revenu: number };
const lireArticles = (v: unknown) => {
  const s = lireObjet(lireObjet(v).stats);
  const r = lireObjet(s.resume);
  return {
    total: lireNombre(r.total_articles),
    actifs: lireNombre(r.articles_actifs),
    enPromo: lireNombre(r.articles_en_promotion),
    top: lireListe(s.top_10)
      .map((x): TopArticle | null => {
        const a = lireObjet(x);
        const id = lireTexte(a.id);
        return id ? { id, nom: lireTexte(a.nom) ?? "Sans nom", vendus: lireNombre(a.quantite_vendue), revenu: lireNombre(a.revenu_genere) } : null;
      })
      .filter((a): a is TopArticle => a !== null),
  };
};

/** `montantCourt` d'ewg, pour l'axe des revenus. */
function montantCourt(n: number): string {
  if (n >= 1_000_000) {
    const m = n / 1_000_000;
    return `${m.toFixed(m < 10 ? 1 : 0).replace(".", ",")} M`;
  }
  if (n >= 1000) return `${Math.round(n / 1000)} k`;
  return String(Math.round(n));
}

/** Sur l'année, les points quotidiens sont regroupés par mois (`_evolutionAffichee`). */
function parMois(points: Point[]): Point[] {
  const mois = new Map<string, number>();
  for (const p of points) {
    const cle = `${p.date.slice(0, 7)}-01`;
    mois.set(cle, (mois.get(cle) ?? 0) + p.revenu);
  }
  return [...mois.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([date, revenu]) => ({ date, revenu }));
}

const ETIQUETTE_JOUR = new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "short", timeZone: "UTC" });
const ETIQUETTE_MOIS = new Intl.DateTimeFormat("fr-FR", { month: "short", timeZone: "UTC" });
const DATE_LONGUE = new Intl.DateTimeFormat("fr-FR", { day: "2-digit", month: "short", year: "numeric", timeZone: "UTC" });

export function Statistiques() {
  const [periode, setPeriode] = useState<Periode>("month");
  const [du, setDu] = useState("");
  const [au, setAu] = useState("");
  // Date du jour au Gabon (UTC+1) : borne haute des sélecteurs.
  const [aujourdhui] = useState(() => new Intl.DateTimeFormat("fr-CA", { timeZone: "Africa/Libreville" }).format(new Date()));

  // `from`/`to` priment côté serveur ; sans les deux dates, rien n'est demandé.
  const personnalisee = periode === "custom";
  const requete = personnalisee ? (du && au && du <= au ? `?from=${du}&to=${au}` : null) : `?periode=${periode}`;
  const ventes = useApi(requete ? `/analytics/vendeur/ventes${requete}` : null, lireVentes);
  const revenus = useApi(requete ? `/analytics/vendeur/revenus${requete}` : null, lireRevenus);
  const articles = useApi(requete ? `/analytics/vendeur/articles${requete}` : null, lireArticles);

  return (
    <div>
      <nav aria-label="Période" className="-mx-4 flex gap-2 overflow-x-auto px-4 scrollbar-none">
        {(Object.keys(PERIODES) as (keyof typeof PERIODES)[]).map((p) => (
          <Puce key={p} actif={periode === p} onClick={() => setPeriode(p)}>
            {PERIODES[p]}
          </Puce>
        ))}
        <Puce actif={personnalisee} onClick={() => setPeriode("custom")} icone="date_range_rounded">
          Personnalisé
        </Puce>
      </nav>

      {personnalisee && (
        <div className="mt-3 flex flex-wrap items-end gap-3">
          <ChampDate id="du" libelle="Du" valeur={du} max={au || aujourdhui} onChange={setDu} />
          <ChampDate id="au" libelle="Au" valeur={au} min={du} max={aujourdhui} onChange={setAu} />
          {du && au && du <= au && (
            <p className="w-full text-ewg-sm text-texte-secondaire">
              Du {DATE_LONGUE.format(new Date(du))} au {DATE_LONGUE.format(new Date(au))}
            </p>
          )}
        </div>
      )}

      {!requete && <p className="mt-6 text-center text-ewg-base text-texte-secondaire">Choisissez les deux dates de la période.</p>}

      {requete && (
        <>
          <div className="mt-5">
            {ventes.etat === "chargement" && <SqueletteCartes />}
            {ventes.etat === "erreur" && <ListeErreur message={ventes.message} onReessayer={ventes.recharger} />}
            {ventes.etat === "ok" && (
              <div className="fondu-phase grid grid-cols-2 gap-3">
                <CarteStat icone="monetization_on_rounded" titre="Chiffre d'affaires" valeur={formatFcfa(ventes.donnees.chiffreAffaires)} classes="text-secondaire-fonce bg-secondaire-fonce/10" />
                <CarteStat icone="shopping_bag_rounded" titre="Commandes" valeur={String(ventes.donnees.commandes)} classes="text-secondaire-fonce bg-secondaire-fonce/10" />
                <CarteStat icone="check_circle_rounded" titre="Livrées" valeur={String(ventes.donnees.livrees)} classes="text-succes bg-succes/10" />
                <CarteStat icone="shopping_cart_rounded" titre="Panier moyen" valeur={formatFcfa(ventes.donnees.panierMoyen)} classes="text-attention bg-attention/10" />
              </div>
            )}
          </div>

          <section className="mt-6">
            {revenus.etat === "chargement" && <div className="shimmer h-72 rounded-2xl bg-white" />}
            {revenus.etat === "erreur" && <ListeErreur message={revenus.message} onReessayer={revenus.recharger} />}
            {revenus.etat === "ok" && <Graphique points={periode === "year" ? parMois(revenus.donnees.evolution) : revenus.donnees.evolution} total={revenus.donnees.total} parMois={periode === "year"} />}
          </section>

          <section className="mt-6">
            {articles.etat === "chargement" && <div className="shimmer h-24 rounded-2xl bg-white" />}
            {articles.etat === "erreur" && <ListeErreur message={articles.message} onReessayer={articles.recharger} />}
            {articles.etat === "ok" && (
              <div className="fondu-phase">
                <div className="grid grid-cols-3 rounded-2xl bg-white p-4 shadow-[0_4px_15px_rgb(24_51_86/0.08)]">
                  <MiniStat icone="inventory_2" libelle="Total" valeur={articles.donnees.total} />
                  <MiniStat icone="check_circle" libelle="Actifs" valeur={articles.donnees.actifs} />
                  <MiniStat icone="local_offer" libelle="En promo" valeur={articles.donnees.enPromo} />
                </div>
                {articles.donnees.top.length > 0 && (
                  <>
                    <h2 className="titre-section mt-5 text-primaire">Top articles</h2>
                    <ol className="mt-3 space-y-2.5">
                      {articles.donnees.top.map((a, i) => (
                        <li key={a.id} className="flex items-center gap-3 rounded-[14px] bg-white p-3.5 shadow-[0_3px_10px_rgb(24_51_86/0.06)]">
                          <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-ewg-lg font-bold ${i < 3 ? "bg-primaire text-white" : "bg-primaire/10 text-primaire"}`}>
                            {i + 1}
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-ewg-lg font-semibold text-primaire">{a.nom}</span>
                            <span className="mt-1 block text-ewg-sm text-primaire/60">{a.vendus} vendus</span>
                          </span>
                          <span className="prix-carte max-w-40 truncate text-secondaire-fonce">{formatFcfa(a.revenu)}</span>
                        </li>
                      ))}
                    </ol>
                  </>
                )}
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}

function Puce({ actif, onClick, icone, children }: { actif: boolean; onClick: () => void; icone?: NomIcone; children: string }) {
  return (
    <button
      type="button"
      aria-pressed={actif}
      onClick={onClick}
      className={`flex min-h-11 shrink-0 items-center gap-1.5 rounded-[20px] border px-3.5 py-2 text-ewg-sm font-semibold transition-colors duration-200 ${
        actif ? "border-primaire bg-primaire text-white" : "border-primaire/15 bg-white text-primaire"
      }`}
    >
      {icone && <Icone nom={icone} taille={16} />}
      {children}
    </button>
  );
}

function ChampDate({ id, libelle, valeur, min, max, onChange }: { id: string; libelle: string; valeur: string; min?: string; max?: string; onChange: (v: string) => void }) {
  return (
    <div className="min-w-36 flex-1">
      <label htmlFor={id} className="mb-1 block text-ewg-sm font-medium text-primaire/60">
        {libelle}
      </label>
      <input
        id={id}
        type="date"
        value={valeur}
        min={min || "2020-01-01"}
        max={max}
        onChange={(e) => onChange(e.target.value)}
        className="h-12 w-full rounded-xl border border-gray-200 bg-white px-3 text-base text-primaire focus:border-secondaire focus:outline-none"
      />
    </div>
  );
}

/** `_buildStatCard`. */
function CarteStat({ icone, titre, valeur, classes }: { icone: NomIcone; titre: string; valeur: string; classes: string }) {
  return (
    <div className="rounded-2xl bg-white p-4 shadow-[0_4px_12px_rgb(24_51_86/0.1)]">
      <span className={`inline-flex rounded-[10px] p-2 ${classes}`}>
        <Icone nom={icone} taille={22} />
      </span>
      <p className="titre-section mt-3 truncate text-primaire">{valeur}</p>
      <p className="mt-1 truncate text-ewg-sm text-texte-secondaire">{titre}</p>
    </div>
  );
}

function SqueletteCartes() {
  return (
    <div className="grid grid-cols-2 gap-3" aria-busy="true" aria-label="Chargement">
      {[0, 1, 2, 3].map((i) => (
        <div key={i} className="shimmer h-30 rounded-2xl bg-white" />
      ))}
    </div>
  );
}

function MiniStat({ icone, libelle, valeur }: { icone: NomIcone; libelle: string; valeur: number }) {
  return (
    <div className="flex flex-col items-center text-primaire">
      <Icone nom={icone} taille={22} />
      <span className="titre-section mt-1.5">{valeur}</span>
      <span className="mt-0.5 text-ewg-xs text-primaire/60">{libelle}</span>
    </div>
  );
}

/**
 * `_buildRevenueChart` : barres turquoise foncé arrondies en haut, quatre
 * graduations, étiquettes de date ; défile horizontalement quand les barres
 * ne tiennent pas (26 px chacune).
 */
function Graphique({ points, total, parMois: mensuel }: { points: Point[]; total: number; parMois: boolean }) {
  if (points.length === 0) {
    return (
      <div className="fondu-phase flex flex-col items-center rounded-2xl bg-white p-6 text-center shadow-[0_4px_15px_rgb(24_51_86/0.08)]">
        <Icone nom="bar_chart_rounded" taille={48} className="text-primaire/30" />
        <p className="mt-3 text-ewg-base text-primaire/60">Aucune donnée de revenus pour cette période</p>
      </div>
    );
  }

  const max = Math.max(...points.map((p) => p.revenu));
  const plafond = max > 0 ? max * 1.2 : 1000;
  const graduations = [4, 3, 2, 1].map((k) => (plafond / 4) * k);
  const etiquette = (d: string) => (mensuel ? ETIQUETTE_MOIS : ETIQUETTE_JOUR).format(new Date(`${d.slice(0, 10)}T00:00:00Z`));
  const largeurMin = points.length * 26;

  return (
    <div className="fondu-phase rounded-2xl bg-white p-5 shadow-[0_4px_15px_rgb(24_51_86/0.08)]">
      <p className="flex items-center gap-3 text-ewg-lg font-semibold text-primaire">
        <span className="rounded-[10px] bg-secondaire/10 p-2 text-secondaire">
          <Icone nom="trending_up_rounded" taille={20} />
        </span>
        Évolution des revenus
      </p>
      <p className="mt-2 text-ewg-md text-texte-secondaire">Total : {formatFcfa(total)}</p>

      <div className="mt-5 flex" role="img" aria-label={`Évolution des revenus, ${points.length} points de mesure, total ${formatFcfa(total)}.`}>
        {/* Axe des montants */}
        <div className="relative h-55 w-13 shrink-0 pb-7.5">
          {graduations.map((g, i) => (
            <span key={g} className="absolute right-1.5 -translate-y-1/2 text-ewg-xs text-texte-secondaire" style={{ top: `${(i / 4) * 190}px` }}>
              {montantCourt(g)}
            </span>
          ))}
        </div>
        <div className="min-w-0 flex-1 overflow-x-auto">
          <div className="relative h-55" style={{ minWidth: `${largeurMin}px` }}>
            {/* Lignes de graduation */}
            {[0, 1, 2, 3].map((i) => (
              <span key={i} className="absolute inset-x-0 h-px bg-primaire/8" style={{ top: `${(i / 4) * 190}px` }} />
            ))}
            <ol className="absolute inset-x-0 top-0 flex h-47.5 items-end justify-around">
              {points.map((p) => (
                <li key={p.date} className="flex h-full flex-1 items-end justify-center" title={`${etiquette(p.date)} : ${formatFcfa(p.revenu)}`}>
                  <span className="w-4 rounded-t-md bg-secondaire-fonce" style={{ height: `${(p.revenu / plafond) * 100}%` }} />
                </li>
              ))}
            </ol>
            <ol className="absolute inset-x-0 bottom-0 flex h-7.5 items-end justify-around" aria-hidden>
              {points.map((p) => (
                <li key={p.date} className="flex-1 truncate text-center text-ewg-xs text-texte-secondaire">
                  {etiquette(p.date)}
                </li>
              ))}
            </ol>
          </div>
        </div>
      </div>
      {largeurMin > 300 && <p className="mt-2 text-ewg-sm text-texte-secondaire">Faites glisser le graphique pour voir toute la période</p>}
    </div>
  );
}
