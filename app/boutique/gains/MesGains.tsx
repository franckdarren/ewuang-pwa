"use client";

import { ListeChargement, ListeErreur, ListeVide, PastilleStatut } from "@/components/ui/EtatsListe";
import { lireListe, lireNombre, lireObjet, lireTexte } from "@/lib/catalogue/types";
import { formatJour } from "@/lib/dates";
import { formatFcfa } from "@/lib/format";
import { classesStatut } from "@/lib/statuts";
import { useApi } from "@/lib/useApi";

/**
 * Gains de la boutique (`/reversements/mes-gains`). Seuls les montants qui lui
 * reviennent sont affichés — jamais le prix de la commande à côté, qui
 * donnerait la commission de la plateforme.
 */

interface Gains {
  payable: number;
  retenu: number;
  dejaEngage: number;
  totalVerse: number;
  versements: { id: string; montant: number; statut: string; payeLe: string | null; creeLe: string }[];
  mouvements: { id: string; type: string; montant: number; numero: string | null; retenue: string | null; creeLe: string }[];
}

function lireGains(v: unknown): Gains {
  const o = lireObjet(v);
  const s = lireObjet(o.situation);
  return {
    payable: lireNombre(s.payable),
    retenu: lireNombre(s.retenu),
    dejaEngage: lireNombre(s.deja_engage),
    totalVerse: lireNombre(o.total_verse ?? s.total_verse),
    versements: lireListe(o.versements).map((x, i) => {
      const r = lireObjet(x);
      return {
        id: lireTexte(r.id) ?? String(i),
        montant: lireNombre(r.montant),
        statut: lireTexte(r.statut) ?? "",
        payeLe: lireTexte(r.paye_at),
        creeLe: lireTexte(r.created_at) ?? "",
      };
    }),
    mouvements: lireListe(o.mouvements).map((x, i) => {
      const m = lireObjet(x);
      return {
        id: lireTexte(m.id) ?? String(i),
        type: lireTexte(m.type) ?? "",
        montant: lireNombre(m.montant),
        numero: lireTexte(lireObjet(m.commande).numero),
        retenue: lireTexte(m.motif_retenue),
        creeLe: lireTexte(m.created_at) ?? "",
      };
    }),
  };
}

const LIBELLES: Record<string, string> = {
  benefice_vente: "Vente",
  contre_passation_benefice: "Annulation de vente",
  reversement: "Versement reçu",
};

export function MesGains() {
  const r = useApi("/reversements/mes-gains?limit=50", lireGains);
  if (r.etat === "chargement") return <ListeChargement />;
  if (r.etat === "erreur") return <ListeErreur message={r.message} onReessayer={r.recharger} />;
  const g = r.donnees;

  return (
    <div className="space-y-5">
      <h1 className="text-xl font-bold text-primaire">Mes gains</h1>

      <section className="rounded-2xl bg-primaire p-5 text-white">
        <p className="text-sm text-white/80">Disponible au prochain versement</p>
        <p className="text-3xl font-bold tabular-nums">{formatFcfa(g.payable)}</p>
        <dl className="mt-3 grid grid-cols-2 gap-2 text-sm">
          <div>
            <dt className="text-white/70">En attente</dt>
            <dd className="font-semibold tabular-nums">{formatFcfa(g.retenu)}</dd>
          </div>
          <div>
            <dt className="text-white/70">Déjà versé</dt>
            <dd className="font-semibold tabular-nums">{formatFcfa(g.totalVerse)}</dd>
          </div>
        </dl>
        <p className="mt-3 text-xs text-white/70">
          Une vente devient versable une fois la commande livrée, et tant qu&apos;aucun remboursement n&apos;est en cours.
        </p>
      </section>

      <section>
        <h2 className="mb-2 font-semibold text-primaire">Versements</h2>
        {g.versements.length === 0 ? (
          <ListeVide titre="Aucun versement pour le moment" />
        ) : (
          <ul className="divide-y divide-bordure overflow-hidden rounded-2xl bg-white ring-1 ring-bordure">
            {g.versements.map((v) => (
              <li key={v.id} className="flex items-center justify-between gap-2 px-4 py-3 text-sm">
                <div>
                  <p className="font-semibold tabular-nums">{formatFcfa(v.montant)}</p>
                  <p className="text-xs text-texte-secondaire">{formatJour(v.payeLe ?? v.creeLe)}</p>
                </div>
                <PastilleStatut libelle={v.statut} classes={classesStatut(v.statut)} />
              </li>
            ))}
          </ul>
        )}
      </section>

      <section>
        <h2 className="mb-2 font-semibold text-primaire">Derniers mouvements</h2>
        {g.mouvements.length === 0 ? (
          <ListeVide titre="Aucun mouvement" />
        ) : (
          <ul className="divide-y divide-bordure overflow-hidden rounded-2xl bg-white ring-1 ring-bordure">
            {g.mouvements.map((m) => (
              <li key={m.id} className="px-4 py-3 text-sm">
                <div className="flex items-center justify-between gap-2">
                  <span>
                    {LIBELLES[m.type] ?? m.type}
                    {m.numero ? ` · ${m.numero}` : ""}
                  </span>
                  <span className={`font-semibold tabular-nums ${m.montant < 0 ? "text-erreur" : "text-succes"}`}>
                    {m.montant > 0 ? "+" : ""}
                    {formatFcfa(m.montant)}
                  </span>
                </div>
                <p className="text-xs text-texte-secondaire">{formatJour(m.creeLe)}</p>
                {m.retenue && <p className="mt-1 text-xs text-[#8a5300]">{m.retenue}</p>}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
