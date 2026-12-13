"use client";

import { Icone, type NomIcone } from "@/components/ui/Icone";
import { ListeChargement, ListeErreur } from "@/components/ui/EtatsListe";
import { lireListe, lireNombre, lireObjet, lireTexte } from "@/lib/catalogue/types";
import { formatJour } from "@/lib/dates";
import { formatFcfa } from "@/lib/format";
import { useApi } from "@/lib/useApi";

/**
 * `MesGainsScreen` d'ewg (`/reversements/mes-gains`) : situation (à recevoir,
 * pas encore versable, versable à la prochaine clôture), « Déjà perçu »,
 * ventes retenues regroupées par cause, versements.
 *
 * Écart volontaire : ewg affiche sous une vente retenue « Vente X · commission
 * Y ». Ces deux montants donnent la commission de la plateforme, qui reste
 * interne : on n'affiche que la part de la boutique.
 */

interface Mouvement {
  id: string;
  montant: number;
  numero: string | null;
  statutCommande: string | null;
  motifRetenue: string | null;
  reference: string | null;
  retenu: boolean;
}

interface Versement {
  id: string;
  montant: number;
  statut: string;
  reference: string | null;
  date: string | null;
}

interface Gains {
  soldeBrut: number;
  retenu: number;
  payable: number;
  dejaEngage: number;
  dernierVersement: string | null;
  totalVerse: number;
  retenues: Mouvement[];
  versements: Versement[];
}

function lireGains(v: unknown): Gains {
  const o = lireObjet(v);
  const s = lireObjet(o.situation);
  return {
    soldeBrut: lireNombre(s.solde_brut),
    retenu: lireNombre(s.retenu),
    payable: lireNombre(s.payable),
    dejaEngage: lireNombre(s.deja_engage),
    dernierVersement: lireTexte(s.dernier_versement_le),
    totalVerse: lireNombre(o.total_verse ?? s.total_verse),
    // `ventesRetenues` d'ewg : les ventes que le serveur dit retenues, les plus récentes d'abord.
    retenues: lireListe(o.mouvements)
      .map((x, i): Mouvement => {
        const m = lireObjet(x);
        const commande = m.commande ? lireObjet(m.commande) : null;
        const motif = lireTexte(m.motif_retenue);
        return {
          id: lireTexte(m.id) ?? String(i),
          montant: lireNombre(m.montant),
          numero: commande ? lireTexte(commande.numero) : null,
          statutCommande: commande ? lireTexte(commande.statut) : null,
          motifRetenue: motif,
          reference: lireTexte(m.reference),
          retenu: lireTexte(m.type) === "benefice_vente" && motif !== null,
        };
      })
      .filter((m) => m.retenu),
    versements: lireListe(o.versements).map((x, i) => {
      const r = lireObjet(x);
      return {
        id: lireTexte(r.id) ?? String(i),
        montant: lireNombre(r.montant),
        statut: lireTexte(r.statut) ?? "",
        reference: lireTexte(r.reference_externe),
        date: lireTexte(r.paye_at) ?? lireTexte(r.created_at),
      };
    }),
  };
}

/** `_CauseRetenue` : pourquoi une vente n'est pas encore versable. */
const CAUSES = [
  { cle: "livraison", titre: "En attente de livraison", sousTitre: "Versable dès que la commande est livrée" },
  { cle: "litige", titre: "Bloqué par un remboursement", sousTitre: "Versable si la demande du client est rejetée" },
  { cle: "orphelin", titre: "À vérifier avec l'assistance", sousTitre: "Ventes rattachées à aucune commande" },
] as const;

function cause(m: Mouvement): (typeof CAUSES)[number]["cle"] {
  if (!m.numero) return "orphelin";
  return m.statutCommande === "Livrée" ? "litige" : "livraison";
}

export function MesGains() {
  const r = useApi("/reversements/mes-gains?limit=50", lireGains);
  if (r.etat === "chargement") return <ListeChargement />;
  if (r.etat === "erreur") return <ListeErreur message={r.message} onReessayer={r.recharger} />;
  const g = r.donnees;

  const vierge = g.soldeBrut === 0 && g.retenu === 0 && g.totalVerse === 0 && g.retenues.length === 0 && g.versements.length === 0;
  if (vierge) return <PremiereVente />;

  return (
    <div className="fondu-phase">
      <Situation gains={g} />

      <div className="mt-3 flex items-center gap-2.5 rounded-xl border border-bordure bg-white p-3.5">
        <Icone nom="check_circle_outline" taille={18} className="text-succes" />
        <div className="min-w-0 flex-1">
          <p className="text-ewg-sm text-texte-secondaire">Déjà perçu</p>
          <p className="mt-0.5 text-ewg-xs text-texte-tertiaire">
            {g.dernierVersement ? `Dernier versement le ${formatJour(g.dernierVersement)}` : "Aucun versement à ce jour"}
          </p>
        </div>
        <p className="text-[15px] font-bold text-primaire">{formatFcfa(g.totalVerse)}</p>
      </div>

      {CAUSES.map((c) => {
        const lignes = g.retenues.filter((m) => cause(m) === c.cle);
        if (lignes.length === 0) return null;
        return (
          <section key={c.cle} className="mt-6">
            <TitreSection titre={c.titre} sousTitre={c.sousTitre} montant={lignes.reduce((t, m) => t + m.montant, 0)} />
            <ul className="mt-2 space-y-2">
              {lignes.map((m) => (
                <li key={m.id} className="flex items-start gap-3 rounded-xl border border-bordure bg-white p-3.5">
                  <Icone nom="hourglass_empty_rounded" taille={18} className="mt-0.5 shrink-0 text-attention" />
                  <div className="min-w-0 flex-1">
                    <p className="text-ewg-base font-semibold text-primaire">Commande {m.numero ?? m.reference ?? "—"}</p>
                    {m.motifRetenue && <p className="mt-0.75 text-ewg-sm leading-[1.3] text-texte-secondaire">{m.motifRetenue}</p>}
                  </div>
                  <p className="shrink-0 text-ewg-base font-bold text-primaire">{formatFcfa(m.montant)}</p>
                </li>
              ))}
            </ul>
          </section>
        );
      })}

      <section className="mt-6">
        <TitreSection titre="Mes versements" sousTitre="Ce que la plateforme vous a déjà viré" />
        {g.versements.length === 0 ? (
          <div className="mt-2 flex flex-col items-center rounded-xl border border-bordure bg-white px-4 py-7 text-center">
            <Icone nom="receipt_long_outlined" taille={32} className="text-texte-tertiaire" />
            <p className="mt-2.5 text-ewg-md text-texte-secondaire">Aucun versement pour le moment.</p>
          </div>
        ) : (
          <ul className="mt-2 space-y-2">
            {g.versements.map((v) => (
              <LigneVersement key={v.id} versement={v} />
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

/** `_CarteSituation` (bleue), ou rouge quand un remboursement a rendu le solde débiteur. */
function Situation({ gains: g }: { gains: Gains }) {
  if (g.payable < 0) {
    return (
      <section className="rounded-2xl bg-erreur p-5 text-white">
        <p className="text-ewg-md text-white/70">Solde à régulariser</p>
        <p className="mt-1.5 text-ewg-display font-bold">{formatFcfa(Math.abs(g.payable))}</p>
        <p className="mt-2.5 text-ewg-sm leading-[1.4] text-white/70">
          Un remboursement est intervenu après votre dernier versement. Ce montant sera déduit de vos prochains gains, vous n&apos;avez rien à payer.
        </p>
      </section>
    );
  }
  const message =
    g.payable > 0
      ? "Ce montant vous sera viré à la prochaine clôture."
      : g.retenu > 0
        ? "Rien à verser pour l’instant : vos gains le deviendront une fois les commandes livrées."
        : "Rien à verser pour l’instant.";
  return (
    <section className="rounded-2xl bg-primaire p-5 text-white">
      <p className="text-ewg-md text-white/70">Vos gains à recevoir</p>
      <p className="mt-1.5 text-ewg-display font-bold">{formatFcfa(g.soldeBrut)}</p>
      {g.retenu > 0 && (
        <p className="mt-3.5 flex justify-between gap-2 text-ewg-md text-white/70">
          <span>Pas encore versable</span>
          <span className="font-medium">- {formatFcfa(g.retenu)}</span>
        </p>
      )}
      <hr className="my-2.5 border-white/24" />
      <p className="flex items-baseline justify-between gap-2">
        <span className="text-ewg-md font-semibold">Versable à la prochaine clôture</span>
        <span className="text-ewg-lg font-bold">{formatFcfa(g.payable)}</span>
      </p>
      <p className="mt-3 text-ewg-sm leading-[1.4] text-white/70">{message}</p>
      {g.dejaEngage > 0 && (
        <p className="mt-2.5 flex items-center gap-1.5 text-ewg-sm text-white/70">
          <Icone nom="schedule" taille={14} />
          {formatFcfa(g.dejaEngage)} déjà engagés dans un virement en préparation
        </p>
      )}
    </section>
  );
}

/** `_LigneVersement` : vert « Versé », ambre « À payer », gris sinon. */
function LigneVersement({ versement: v }: { versement: Versement }) {
  const paye = v.statut === "Payé";
  const enAttente = v.statut === "À payer";
  const couleur = paye ? "text-succes" : enAttente ? "text-attention" : "text-texte-tertiaire";
  const icone: NomIcone = paye ? "check_circle" : "schedule";
  return (
    <li className="flex items-start gap-3 rounded-xl border border-bordure bg-white p-3.5">
      <Icone nom={icone} taille={18} className={`mt-0.5 shrink-0 ${couleur}`} />
      <div className="min-w-0 flex-1">
        <p className="flex flex-wrap items-baseline gap-x-2">
          <span className={`text-ewg-base font-semibold ${couleur}`}>{paye ? "Versé" : v.statut}</span>
          <span className="text-ewg-sm text-texte-secondaire">{v.date ? formatJour(v.date) : "—"}</span>
        </p>
        {v.reference && <p className="mt-0.75 font-mono text-ewg-xs text-texte-secondaire">Réf. {v.reference}</p>}
      </div>
      <p className="shrink-0 text-ewg-base font-bold text-primaire">{formatFcfa(v.montant)}</p>
    </li>
  );
}

function TitreSection({ titre, sousTitre, montant }: { titre: string; sousTitre: string; montant?: number }) {
  return (
    <div className="flex items-start gap-2">
      <div className="min-w-0 flex-1">
        <h2 className="text-ewg-lg font-bold text-primaire">{titre}</h2>
        <p className="mt-0.5 text-ewg-sm text-texte-secondaire">{sousTitre}</p>
      </div>
      {montant !== undefined && <p className="shrink-0 text-ewg-base font-bold text-attention">{formatFcfa(montant)}</p>}
    </div>
  );
}

/** `_PremiereVente` : aucun gain encore, et comment ils arrivent. */
function PremiereVente() {
  const etapes = [
    ["Le client paie sa commande", "Votre part est créditée aussitôt, commission de la plateforme déduite."],
    ["La commande est livrée", "Votre gain devient versable. Avant la livraison, il reste en attente."],
    ["Ewuang vous vire vos gains", "Chaque virement s’ajoute à « Mes versements », avec sa référence opérateur."],
  ];
  return (
    <div className="fondu-phase rounded-2xl border border-bordure bg-white p-5">
      <div className="flex flex-col items-center text-center">
        <Icone nom="storefront_outlined" taille={36} className="text-texte-tertiaire" />
        <p className="mt-2.5 text-ewg-lg font-bold text-primaire">Aucun gain pour le moment</p>
        <p className="mt-1.5 text-ewg-md leading-[1.4] text-texte-secondaire">Vos gains apparaîtront ici dès votre première commande payée.</p>
      </div>
      <ol className="mt-5.5 space-y-4">
        {etapes.map(([titre, detail], i) => (
          <li key={titre} className="flex items-start gap-3">
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primaire/8 text-ewg-sm font-bold text-primaire">{i + 1}</span>
            <span>
              <span className="block text-ewg-base font-semibold text-primaire">{titre}</span>
              <span className="mt-0.5 block text-ewg-sm leading-[1.4] text-texte-secondaire">{detail}</span>
            </span>
          </li>
        ))}
      </ol>
    </div>
  );
}
