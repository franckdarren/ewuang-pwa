"use client";

import { useState } from "react";
import { EntreeCarte } from "@/components/animations/EntreeCarte";
import { LienAvant } from "@/components/animations/Glissement";
import { Confirmation } from "@/components/ui/Confirmation";
import { FeuilleBas } from "@/components/ui/FeuilleBas";
import { Icone, type NomIcone } from "@/components/ui/Icone";
import { ListeChargement, ListeErreur, ListeVide, PastilleStatut } from "@/components/ui/EtatsListe";
import { OverlayChargement } from "@/components/ui/OverlayChargement";
import { afficherToast } from "@/components/ui/Toast";
import { apiEnvoyer } from "@/lib/apiFetch";
import { lireRemboursements, STATUT_ANNULABLE, type Remboursement } from "@/lib/apresVente/types";
import { formatJour, formatJourHeure } from "@/lib/dates";
import { formatFcfa } from "@/lib/format";
import { useApi } from "@/lib/useApi";

const ARBITRAGE = "En attente arbitrage admin";
const TRAITEMENT = "En traitement par l'admin";
const REMBOURSEE = "Remboursée";
const REJETEE = "Rejetée";

/** `remboursementStatutColor` / `Label` / `Icone` d'ewg (remboursement_ui.dart). */
const STATUTS: Record<string, { classes: string; libelle: string; icone: NomIcone }> = {
  [STATUT_ANNULABLE]: { classes: "text-attention bg-attention/12", libelle: "Attente vendeur", icone: "storefront_outlined" },
  [ARBITRAGE]: { classes: "text-[#c2410c] bg-[#c2410c]/12", libelle: "À arbitrer", icone: "balance_rounded" },
  [TRAITEMENT]: { classes: "text-primaire bg-primaire/12", libelle: "En traitement", icone: "gavel_rounded" },
  [REMBOURSEE]: { classes: "text-succes bg-succes/12", libelle: REMBOURSEE, icone: "payments_outlined" },
  [REJETEE]: { classes: "text-erreur bg-erreur/12", libelle: REJETEE, icone: "cancel_outlined" },
  Annulée: { classes: "text-texte-tertiaire bg-texte-tertiaire/12", libelle: "Annulée", icone: "do_not_disturb_on_outlined" },
};
const STATUT_DEFAUT = { classes: "text-texte-secondaire bg-surface", libelle: "", icone: "info_outline_rounded" as NomIcone };
const visuel = (s: string) => STATUTS[s] ?? { ...STATUT_DEFAUT, libelle: s };

const estActif = (r: Remboursement) => [STATUT_ANNULABLE, ARBITRAGE, TRAITEMENT].includes(r.statut);
const estPartiel = (r: Remboursement) => r.montantAccorde !== null && r.montantAccorde < r.montant;
const titre = (r: Remboursement) => r.numeroCommande || "Demande de remboursement";

/** Les puces de `MesRemboursementsPage`. */
const FILTRES: { libelle: string; garde: (r: Remboursement) => boolean }[] = [
  { libelle: "Toutes", garde: () => true },
  { libelle: "En cours", garde: estActif },
  { libelle: REMBOURSEE, garde: (r) => r.statut === REMBOURSEE },
  { libelle: REJETEE, garde: (r) => r.statut === REJETEE },
];

/**
 * `MesRemboursementsPage` d'ewg : puces avec compteur, cartes (icône de
 * statut, n° de commande, montant · date, pastille, motif, pied d'état),
 * fiche en feuille du bas (montant sur aplat primaire, suivi) ; bouton
 * flottant « Nouvelle demande ». Les demandes annulées sont masquées.
 */
export function ListeRemboursements() {
  const r = useApi("/remboursements/user", lireRemboursements);
  const [indexFiltre, setIndexFiltre] = useState(0);
  const [ouverte, setOuverte] = useState<Remboursement | null>(null);
  const [aAnnuler, setAAnnuler] = useState<Remboursement | null>(null);
  const [enCours, setEnCours] = useState(false);

  const toutes = r.etat === "ok" ? r.donnees.filter((x) => x.statut !== "Annulée") : [];
  const visibles = toutes.filter(FILTRES[indexFiltre].garde);

  async function annuler(rb: Remboursement) {
    setAAnnuler(null);
    setEnCours(true);
    const res = await apiEnvoyer(`/remboursements/${rb.id}/annuler`, "PATCH", undefined, "La demande n'a pas pu être annulée.");
    setEnCours(false);
    afficherToast(res.ok ? "Demande annulée." : res.message);
    if (res.ok) r.recharger();
  }

  return (
    <>
      {enCours && <OverlayChargement message="Annulation de la demande..." />}

      {toutes.length > 0 && (
        <nav aria-label="Filtrer par statut" className="mx-auto flex w-full max-w-3xl gap-2 overflow-x-auto px-4 pb-2 pt-3 scrollbar-none">
          {FILTRES.map((f, i) => {
            const actif = indexFiltre === i;
            const n = toutes.filter(f.garde).length;
            return (
              <button
                key={f.libelle}
                type="button"
                aria-pressed={actif}
                aria-label={`${f.libelle}, ${n} demande${n > 1 ? "s" : ""}`}
                onClick={() => setIndexFiltre(i)}
                className={`flex min-h-11 shrink-0 items-center gap-1.5 rounded-[20px] border px-3.5 py-2 text-ewg-sm font-semibold transition-colors duration-200 ${
                  actif ? "border-primaire bg-primaire text-white" : "border-primaire/15 bg-white text-primaire"
                }`}
              >
                {f.libelle}
                <span className={`rounded-full px-1.5 text-ewg-xs font-bold ${actif ? "bg-white/25" : "bg-primaire/8"}`}>{n}</span>
              </button>
            );
          })}
        </nav>
      )}

      <main className="mx-auto w-full max-w-3xl flex-1 px-4 pt-1" style={{ paddingBottom: "calc(env(safe-area-inset-bottom) + 6rem)" }}>
        {r.etat === "chargement" && <ListeChargement lignes={4} />}
        {r.etat === "erreur" && <ListeErreur message={r.message} onReessayer={r.recharger} />}
        {r.etat === "ok" && toutes.length === 0 && (
          <ListeVide titre="Aucune demande de remboursement" icone="account_balance_wallet_outlined">
            {"Une commande payée qui pose problème ?\nDemandez son remboursement et suivez l'avancement ici."}
          </ListeVide>
        )}
        {toutes.length > 0 && visibles.length === 0 && (
          <div className="fondu-phase flex flex-col items-center px-8 py-8 text-center">
            <span className="flex h-22 w-22 items-center justify-center rounded-full bg-secondaire/8 text-secondaire/70">
              <Icone nom="filter_alt_off_outlined" taille={40} />
            </span>
            <p className="mt-5 text-ewg-lg font-bold text-primaire">Aucune demande « {FILTRES[indexFiltre].libelle} »</p>
            <p className="mt-2 text-ewg-base text-texte-secondaire">Aucun de vos dossiers n&apos;est dans cet état pour le moment.</p>
            <button type="button" onClick={() => setIndexFiltre(0)} className="mt-7 rounded-[14px] bg-primaire px-6 py-3.5 text-ewg-base font-semibold text-white">
              Voir toutes mes demandes
            </button>
          </div>
        )}
        {visibles.length > 0 && (
          <ul className="fondu-phase space-y-3">
            {visibles.map((rb, i) => (
              <li key={rb.id}>
                <EntreeCarte rang={i}>
                  <CarteRemboursement remboursement={rb} onOuvrir={() => setOuverte(rb)} />
                </EntreeCarte>
              </li>
            ))}
          </ul>
        )}
      </main>

      <LienAvant
        href="/remboursements/nouveau"
        className="fixed right-4 z-30 flex h-14 items-center gap-3 rounded-2xl bg-primaire pl-4 pr-5 text-ewg-base font-bold text-white shadow-[0_3px_8px_rgb(0_0_0/0.2)] active:scale-[0.97]"
        style={{ bottom: "calc(env(safe-area-inset-bottom) + 16px)" }}
      >
        <Icone nom="add_rounded" taille={24} />
        Nouvelle demande
      </LienAvant>

      <FeuilleBas ouverte={ouverte !== null} onFermer={() => setOuverte(null)} titre={ouverte ? titre(ouverte) : "Remboursement"}>
        {ouverte && (
          <FicheRemboursement
            remboursement={ouverte}
            onAnnuler={() => {
              setOuverte(null);
              setAAnnuler(ouverte);
            }}
          />
        )}
      </FeuilleBas>

      {aAnnuler && (
        <Confirmation
          titre="Annuler la demande"
          texte={`Votre demande de remboursement de ${formatFcfa(aAnnuler.montant)} sera retirée. Vous pourrez en déposer une nouvelle si le problème persiste.`}
          action="Annuler la demande"
          onAnnuler={() => setAAnnuler(null)}
          onConfirmer={() => void annuler(aAnnuler)}
        />
      )}
    </>
  );
}

/** `_CarteRemboursement`. */
function CarteRemboursement({ remboursement: rb, onOuvrir }: { remboursement: Remboursement; onOuvrir: () => void }) {
  const v = visuel(rb.statut);
  return (
    <button
      type="button"
      onClick={onOuvrir}
      className="block w-full rounded-[14px] border border-bordure bg-white p-3.5 text-left shadow-[0_1px_3px_rgb(0_0_0/0.06)] active:bg-primaire/3"
    >
      <span className="flex items-center gap-3">
        <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${v.classes}`}>
          <Icone nom={v.icone} taille={20} />
        </span>
        <span className="line-clamp-2 min-w-0 flex-1 text-ewg-lg font-bold text-primaire">{titre(rb)}</span>
      </span>
      <span className="mt-2 flex items-center">
        <span className="prix-carte shrink-0 text-primaire">{formatFcfa(rb.montant)}</span>
        <span className="text-ewg-xs text-texte-tertiaire">&nbsp;&nbsp;·&nbsp;&nbsp;</span>
        <span className="min-w-0 flex-1 truncate text-ewg-xs text-texte-tertiaire">{formatJour(rb.creeLe)}</span>
        <span className="ml-2 shrink-0">
          <PastilleStatut libelle={v.libelle} classes={v.classes} />
        </span>
      </span>
      <span className="mt-3 line-clamp-2 text-ewg-md text-texte-secondaire">{rb.motif}</span>
      <PiedCarte remboursement={rb} />
    </button>
  );
}

/** `_PiedCarte` : l'état du dossier en une ligne. */
function PiedCarte({ remboursement: rb }: { remboursement: Remboursement }) {
  let etat: { icone: NomIcone; libelle: string; classes: string };
  if (rb.statut === REMBOURSEE) etat = { icone: "check_circle_outline_rounded", libelle: "Remboursement accordé", classes: "bg-succes/8 text-succes" };
  else if (rb.statut === REJETEE) etat = { icone: "cancel_outlined", libelle: "Demande rejetée", classes: "bg-erreur/8 text-erreur" };
  else if (rb.decisionVendeur)
    etat = {
      icone: "mark_chat_read_outlined",
      libelle: `Le vendeur a répondu : ${rb.decisionVendeur}`,
      classes: rb.decisionVendeur === "Acceptée" ? "bg-succes/8 text-succes" : "bg-secondaire-fonce/8 text-secondaire-fonce",
    };
  else if (rb.statut === STATUT_ANNULABLE) etat = { icone: "storefront_outlined", libelle: "En attente de la réponse du vendeur", classes: "bg-surface text-texte-secondaire" };
  else etat = { icone: "balance_rounded", libelle: "Arbitrage de l'équipe en cours", classes: "bg-surface text-texte-secondaire" };

  return (
    <span className={`mt-3 flex items-center gap-2 rounded-[10px] px-2.5 py-2 text-ewg-sm font-semibold ${etat.classes}`}>
      <Icone nom={etat.icone} taille={16} />
      <span className="min-w-0 flex-1 truncate">{etat.libelle}</span>
      <Icone nom="chevron_right_rounded" taille={18} />
    </span>
  );
}

/** `_FicheRemboursement`. */
function FicheRemboursement({ remboursement: rb, onAnnuler }: { remboursement: Remboursement; onAnnuler: () => void }) {
  const v = visuel(rb.statut);
  return (
    <>
      <div className="mt-1 flex items-center justify-between gap-2">
        <p className="text-ewg-xs text-texte-tertiaire">Demandée le {formatJourHeure(rb.creeLe)}</p>
        <PastilleStatut libelle={v.libelle} classes={v.classes} />
      </div>

      <p className="mt-5 flex items-center justify-between gap-3 rounded-2xl bg-primaire p-4">
        <span className="text-ewg-md text-white/70">{rb.statut === REMBOURSEE ? "Montant remboursé" : "Montant demandé"}</span>
        <span className="prix-total truncate text-white">{formatFcfa(rb.montant)}</span>
      </p>

      <h3 className="mt-6 text-ewg-base font-bold text-primaire">Suivi de la demande</h3>
      <div className="mt-3.5">
        <Chronologie remboursement={rb} />
      </div>

      {rb.statut === STATUT_ANNULABLE && (
        <button type="button" onClick={onAnnuler} className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl border border-erreur py-3.5 text-ewg-base font-bold text-erreur">
          <Icone nom="do_not_disturb_on_outlined" taille={20} />
          Annuler la demande
        </button>
      )}
    </>
  );
}

type Bloc = { icone: NomIcone; titre: string; texte?: string | null; classes?: string; date?: string };

/** `RemboursementTimeline` : un bloc par étape franchie, pastille d'icône teintée. */
function Chronologie({ remboursement: rb }: { remboursement: Remboursement }) {
  const blocs: Bloc[] = [{ icone: "person_outline", titre: "Demande du client", texte: rb.motif, date: formatJourHeure(rb.creeLe) }];

  if (rb.decisionVendeur) {
    const acceptee = rb.decisionVendeur === "Acceptée";
    const refusee = rb.decisionVendeur === "Refusée";
    blocs.push({
      icone: acceptee ? "check_circle_outline" : refusee ? "cancel_outlined" : "schedule",
      titre: `Réponse du vendeur : ${rb.decisionVendeur}`,
      texte: rb.motifVendeur,
      classes: acceptee ? "text-succes bg-succes/10" : refusee ? "text-erreur bg-erreur/10" : undefined,
    });
  } else if (rb.statut === STATUT_ANNULABLE) {
    blocs.push({
      icone: "schedule_rounded",
      titre: "En attente de la réponse du vendeur",
      texte: rb.echeanceVendeur
        ? `Il a jusqu'au ${formatJourHeure(rb.echeanceVendeur)} pour répondre. Passé ce délai, la demande part en arbitrage.`
        : "Sans réponse de sa part, la demande partira en arbitrage.",
      classes: "text-attention bg-attention/10",
    });
  }

  if (rb.conclusion) blocs.push({ icone: "gavel_outlined", titre: "Conclusion de l'administration", texte: rb.conclusion });

  if (rb.statut === REMBOURSEE) {
    const accorde = rb.montantAccorde ?? rb.montant;
    blocs.push({
      icone: "payments_outlined",
      titre: estPartiel(rb) ? "Remboursement partiel validé" : "Remboursement validé",
      texte: estPartiel(rb)
        ? `Le versement de ${formatFcfa(accorde)} sur les ${formatFcfa(rb.montant)} demandés vous parviendra sous peu.`
        : `Le versement de ${formatFcfa(accorde)} vous parviendra sous peu.`,
      classes: "text-succes bg-succes/10",
      date: formatJourHeure(rb.rembourseLe ?? rb.misAJour),
    });
  } else if (rb.statut === REJETEE) {
    blocs.push({ icone: "cancel_outlined", titre: "Demande rejetée", classes: "text-erreur bg-erreur/10", date: formatJourHeure(rb.misAJour) });
  } else if (rb.statut === ARBITRAGE || rb.statut === TRAITEMENT) {
    blocs.push({ icone: "balance_rounded", titre: "Arbitrage de l'équipe en cours", texte: "La décision finale revient à l'administration Ewuang." });
  }

  return (
    <ol>
      {blocs.map((b) => {
        const classes = b.classes ?? "text-primaire bg-primaire/10";
        return (
          <li key={b.titre} className="mb-3.5 flex items-start gap-3">
            <span className={`shrink-0 rounded-[10px] p-2 ${classes}`}>
              <Icone nom={b.icone} taille={18} />
            </span>
            <span className="min-w-0 flex-1">
              <span className={`block text-ewg-md font-bold ${classes.split(" ")[0]}`}>{b.titre}</span>
              {b.texte && <span className="mt-0.5 block whitespace-pre-line text-ewg-md leading-[1.4] text-texte-secondaire">{b.texte}</span>}
              {b.date && <span className="mt-1 block text-ewg-xs text-texte-tertiaire">{b.date}</span>}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
