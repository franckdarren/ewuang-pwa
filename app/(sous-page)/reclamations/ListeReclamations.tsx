"use client";

import { useRouter } from "next/navigation";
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
import { lireReclamations, type Reclamation } from "@/lib/apresVente/types";
import { lireFil } from "@/lib/chat/types";
import { lireObjet } from "@/lib/catalogue/types";
import { formatJour, formatJourHeure } from "@/lib/dates";
import { classesStatut, normaliser } from "@/lib/statuts";
import { useApi } from "@/lib/useApi";

const EN_ATTENTE = "En attente de traitement";
const EN_COURS = "En cours";
const RESOLUE = "Résolue";
const REJETEE = "Rejetée";
/** Les puces de `MesReclamationsPage`, dans le même ordre (`null` = « Toutes »). */
const FILTRES = [null, EN_ATTENTE, EN_COURS, RESOLUE, REJETEE] as const;

const est = (statut: string, attendu: string) => normaliser(statut) === normaliser(attendu);
const estClos = (s: string) => est(s, RESOLUE) || est(s, REJETEE) || est(s, "Remboursée");
const libelleStatut = (s: string) => (est(s, EN_ATTENTE) ? "En attente" : s);
const titre = (r: Reclamation) => r.numeroCommande || "Réclamation";

function iconeStatut(s: string): NomIcone {
  if (est(s, EN_ATTENTE)) return "hourglass_top_rounded";
  if (est(s, EN_COURS)) return "support_agent_rounded";
  if (est(s, RESOLUE)) return "task_alt_rounded";
  if (est(s, "Remboursée")) return "payments_outlined";
  if (est(s, REJETEE)) return "cancel_outlined";
  return "info_outline_rounded";
}

/**
 * `MesReclamationsPage` d'ewg : puces de statut avec compteur, cartes (icône
 * de statut, n° de commande, date, pastille, description, pied « réponse »),
 * fiche en feuille du bas avec la réponse, le suivi en trois étapes et les
 * actions ; bouton flottant « Nouvelle réclamation ».
 */
export function ListeReclamations() {
  const router = useRouter();
  const r = useApi("/reclamations/user?limit=50", lireReclamations);
  const [filtre, setFiltre] = useState<string | null>(null);
  const [ouverte, setOuverte] = useState<Reclamation | null>(null);
  const [aAnnuler, setAAnnuler] = useState<Reclamation | null>(null);
  const [chargement, setChargement] = useState<string | null>(null);

  const toutes = r.etat === "ok" ? r.donnees : [];
  const compte = (s: string | null) => (s === null ? toutes.length : toutes.filter((x) => est(x.statut, s)).length);
  const visibles = filtre === null ? toutes : toutes.filter((x) => est(x.statut, filtre));

  async function discuter(rec: Reclamation) {
    setOuverte(null);
    setChargement("Ouverture de la discussion...");
    const res = await apiEnvoyer("/chat/contact-admin", "POST", { reclamation_id: rec.id }, "Impossible de joindre le service client pour le moment.");
    const fil = res.ok ? lireFil(lireObjet(res.donnees).thread) : null;
    if (fil) return router.push(`/messages/${fil.id}`);
    setChargement(null);
    afficherToast(res.ok ? "Impossible d'ouvrir la discussion." : res.message);
  }

  async function annuler(rec: Reclamation) {
    setAAnnuler(null);
    setChargement("Annulation en cours...");
    const res = await apiEnvoyer(`/reclamations/${rec.id}/delete`, "DELETE", undefined, "La réclamation n'a pas pu être annulée.");
    setChargement(null);
    afficherToast(res.ok ? "Réclamation annulée." : res.message);
    if (res.ok) r.recharger();
  }

  return (
    <>
      {chargement && <OverlayChargement message={chargement} />}

      {toutes.length > 0 && (
        <nav aria-label="Filtrer par statut" className="mx-auto flex w-full max-w-3xl gap-2 overflow-x-auto px-4 pb-2 pt-3 scrollbar-none">
          {FILTRES.map((s) => {
            const actif = filtre === s;
            const libelle = s === null ? "Toutes" : libelleStatut(s);
            return (
              <button
                key={s ?? "toutes"}
                type="button"
                aria-pressed={actif}
                aria-label={`${libelle}, ${compte(s)} réclamation${compte(s) > 1 ? "s" : ""}`}
                onClick={() => setFiltre(s)}
                className={`flex min-h-11 shrink-0 items-center gap-1.5 rounded-[20px] border px-3.5 py-2 text-ewg-sm font-semibold transition-colors duration-200 ${
                  actif ? "border-primaire bg-primaire text-white" : "border-primaire/15 bg-white text-primaire"
                }`}
              >
                {libelle}
                <span className={`rounded-full px-1.5 text-ewg-xs font-bold ${actif ? "bg-white/25" : "bg-primaire/8"}`}>{compte(s)}</span>
              </button>
            );
          })}
        </nav>
      )}

      <main className="mx-auto w-full max-w-3xl flex-1 px-4 pt-1" style={{ paddingBottom: "calc(env(safe-area-inset-bottom) + 6rem)" }}>
        {r.etat === "chargement" && <ListeChargement lignes={4} />}
        {r.etat === "erreur" && <ListeErreur message={r.message} onReessayer={r.recharger} />}
        {r.etat === "ok" && toutes.length === 0 && (
          <ListeVide titre="Aucune réclamation" icone="support_agent_outlined">
            {"Un problème avec une commande ?\nSignalez-le ici, notre équipe vous répondra."}
          </ListeVide>
        )}
        {r.etat === "ok" && toutes.length > 0 && visibles.length === 0 && filtre && (
          <div className="fondu-phase flex flex-col items-center px-8 py-8 text-center">
            <span className="flex h-22 w-22 items-center justify-center rounded-full bg-secondaire/8 text-secondaire/70">
              <Icone nom="filter_alt_off_outlined" taille={40} />
            </span>
            <p className="mt-5 text-ewg-lg font-bold text-primaire">Aucune réclamation « {libelleStatut(filtre)} »</p>
            <p className="mt-2 text-ewg-base text-texte-secondaire">Aucun de vos dossiers n&apos;est dans cet état pour le moment.</p>
            <button type="button" onClick={() => setFiltre(null)} className="mt-7 rounded-[14px] bg-primaire px-6 py-3.5 text-ewg-base font-semibold text-white">
              Voir toutes mes réclamations
            </button>
          </div>
        )}
        {visibles.length > 0 && (
          <ul className="fondu-phase space-y-3">
            {visibles.map((rec, i) => (
              <li key={rec.id}>
                <EntreeCarte rang={i}>
                  <CarteReclamation reclamation={rec} onOuvrir={() => setOuverte(rec)} />
                </EntreeCarte>
              </li>
            ))}
          </ul>
        )}
      </main>

      <LienAvant
        href="/reclamations/nouvelle"
        className="fixed right-4 z-30 flex h-14 items-center gap-3 rounded-2xl bg-primaire pl-4 pr-5 text-ewg-base font-bold text-white shadow-[0_3px_8px_rgb(0_0_0/0.2)] active:scale-[0.97]"
        style={{ bottom: "calc(env(safe-area-inset-bottom) + 16px)" }}
      >
        <Icone nom="add_rounded" taille={24} />
        Nouvelle réclamation
      </LienAvant>

      <FeuilleBas ouverte={ouverte !== null} onFermer={() => setOuverte(null)} titre={ouverte ? titre(ouverte) : "Réclamation"}>
        {ouverte && (
          <FicheReclamation
            reclamation={ouverte}
            onDiscuter={() => void discuter(ouverte)}
            onAnnuler={() => {
              setOuverte(null);
              setAAnnuler(ouverte);
            }}
          />
        )}
      </FeuilleBas>

      {aAnnuler && (
        <Confirmation
          titre="Annuler la réclamation"
          texte="Elle sera définitivement supprimée. Vous pourrez en déposer une nouvelle si le problème persiste."
          action="Supprimer"
          onAnnuler={() => setAAnnuler(null)}
          onConfirmer={() => void annuler(aAnnuler)}
        />
      )}
    </>
  );
}

/** `_CarteReclamation`. */
function CarteReclamation({ reclamation: rec, onOuvrir }: { reclamation: Reclamation; onOuvrir: () => void }) {
  const classes = classesStatut(rec.statut);
  return (
    <button
      type="button"
      onClick={onOuvrir}
      className="block w-full rounded-[14px] border border-bordure bg-white p-3.5 text-left shadow-[0_1px_3px_rgb(0_0_0/0.06)] active:bg-primaire/3"
    >
      <span className="flex items-center gap-3">
        <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${classes}`}>
          <Icone nom={iconeStatut(rec.statut)} taille={20} />
        </span>
        <span className="line-clamp-2 min-w-0 flex-1 text-ewg-lg font-bold text-primaire">{titre(rec)}</span>
      </span>
      <span className="mt-2 flex items-center gap-2">
        <span className="min-w-0 flex-1 truncate text-ewg-xs text-texte-tertiaire">{formatJour(rec.creeLe)}</span>
        <PastilleStatut libelle={libelleStatut(rec.statut)} classes={classes} />
      </span>
      <span className="mt-3 line-clamp-2 text-ewg-md text-texte-secondaire">{rec.description}</span>
      <PiedCarte reclamation={rec} />
    </button>
  );
}

/** `_PiedCarte` : ce que le client attend, dit en une ligne. */
function PiedCarte({ reclamation: rec }: { reclamation: Reclamation }) {
  const aRepondu = rec.reponse !== null;
  const [icone, libelle]: [NomIcone, string] = aRepondu
    ? ["mark_chat_read_outlined", "L'équipe vous a répondu"]
    : estClos(rec.statut)
      ? ["task_alt_rounded", "Dossier clôturé"]
      : ["hourglass_empty_rounded", "En attente de réponse"];
  return (
    <span
      className={`mt-3 flex items-center gap-2 rounded-[10px] px-2.5 py-2 text-ewg-sm font-semibold ${
        aRepondu ? "bg-secondaire-fonce/8 text-secondaire-fonce" : "bg-surface text-texte-secondaire"
      }`}
    >
      <Icone nom={icone} taille={16} />
      <span className="min-w-0 flex-1 truncate">{libelle}</span>
      <Icone nom="chevron_right_rounded" taille={18} />
    </span>
  );
}

type PropsFiche = { reclamation: Reclamation; onDiscuter: () => void; onAnnuler: () => void };

/** `_FicheReclamation`. */
function FicheReclamation({ reclamation: rec, onDiscuter, onAnnuler }: PropsFiche) {
  const clos = estClos(rec.statut);
  return (
    <>
      <div className="mt-1 flex items-center justify-between gap-2">
        <p className="text-ewg-xs text-texte-tertiaire">Envoyée le {formatJourHeure(rec.creeLe)}</p>
        <PastilleStatut libelle={libelleStatut(rec.statut)} classes={classesStatut(rec.statut)} />
      </div>

      <div className="mt-5">
        {rec.reponse ? (
          <div className="rounded-[14px] border border-secondaire-fonce/25 bg-secondaire-fonce/8 p-4">
            <p className="flex items-center gap-2 text-ewg-md font-bold text-secondaire-fonce">
              <Icone nom="support_agent_rounded" taille={20} />
              Réponse de l&apos;équipe
            </p>
            <p className="mt-2.5 whitespace-pre-line text-ewg-base leading-normal text-primaire">{rec.reponse}</p>
          </div>
        ) : (
          <p className="flex items-center gap-3 rounded-[14px] border border-bordure bg-surface p-3.5 text-ewg-md text-texte-secondaire">
            <Icone nom={clos ? "task_alt_rounded" : "hourglass_empty_rounded"} taille={20} className="shrink-0" />
            {clos
              ? "Ce dossier est clôturé, sans message de l'équipe."
              : "Notre équipe n'a pas encore répondu. Vous serez notifié dès qu'elle le fera."}
          </p>
        )}
      </div>

      {rec.reponseVendeur && (
        <div className="mt-3 rounded-[14px] border border-bordure bg-surface p-3.5">
          <p className="text-ewg-sm font-bold text-primaire">Réponse de la boutique</p>
          <p className="mt-1.5 whitespace-pre-line text-ewg-md text-texte-secondaire">{rec.reponseVendeur}</p>
        </div>
      )}

      <h3 className="mt-6 text-ewg-base font-bold text-primaire">Suivi de la demande</h3>
      <Suivi reclamation={rec} />

      <h3 className="mt-6 text-ewg-base font-bold text-primaire">Ce que vous avez signalé</h3>
      <p className="mt-2.5 whitespace-pre-line rounded-xl border border-bordure bg-surface p-3.5 text-ewg-md text-texte-secondaire">{rec.description}</p>

      {rec.remboursementId && (
        <p className="mt-5 flex items-center gap-3 rounded-[14px] border border-succes/25 bg-succes/8 p-3.5 text-ewg-md text-texte-secondaire">
          <Icone nom="payments_outlined" taille={20} className="shrink-0 text-succes" />
          Ce dossier a été soldé par un remboursement. Suivez-le dans « Mes remboursements ».
        </p>
      )}

      <button type="button" onClick={onDiscuter} className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-primaire py-3.5 text-ewg-base font-bold text-white active:scale-[0.98]">
        <Icone nom="forum_outlined" taille={20} />
        Discuter avec l&apos;équipe
      </button>
      <p className="mt-2 text-center text-ewg-xs text-texte-secondaire">Vous pouvez y joindre des photos de l&apos;article.</p>

      {est(rec.statut, EN_ATTENTE) && (
        <button type="button" onClick={onAnnuler} className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl border border-erreur py-3.5 text-ewg-base font-bold text-erreur">
          <Icone nom="delete_outline_rounded" taille={20} />
          Annuler ma réclamation
        </button>
      )}
    </>
  );
}

/** `_SuiviReclamation` : trois jalons reliés par un trait, pleins une fois atteints. */
function Suivi({ reclamation: rec }: { reclamation: Reclamation }) {
  const priseEnCharge = !est(rec.statut, EN_ATTENTE);
  const clos = estClos(rec.statut);
  const etapes = [
    { titre: "Réclamation envoyée", detail: formatJourHeure(rec.creeLe), atteinte: true, couleur: "bg-primaire border-primaire" },
    {
      titre: "Prise en charge par l'équipe",
      detail: priseEnCharge && !clos ? formatJourHeure(rec.misAJour) : null,
      atteinte: priseEnCharge,
      couleur: "bg-secondaire-fonce border-secondaire-fonce",
    },
    {
      titre: clos ? (est(rec.statut, REJETEE) ? "Réclamation rejetée" : "Réclamation résolue") : "Clôture du dossier",
      detail: clos ? formatJourHeure(rec.misAJour) : null,
      atteinte: clos,
      couleur: est(rec.statut, REJETEE) ? "bg-erreur border-erreur" : "bg-succes border-succes",
    },
  ];
  return (
    <ol className="mt-3.5">
      {etapes.map((e, i) => {
        const dernier = i === etapes.length - 1;
        return (
          <li key={e.titre} className="flex gap-3">
            <span className="flex w-4 flex-col items-center">
              <span className={`mt-0.75 h-3.5 w-3.5 shrink-0 rounded-full border-2 ${e.atteinte ? e.couleur : "border-bordure bg-white"}`} />
              {!dernier && <span className={`w-0.5 flex-1 ${e.atteinte ? "bg-primaire/35" : "bg-bordure"}`} />}
            </span>
            <span className={`min-w-0 flex-1 ${dernier ? "" : "pb-4.5"}`}>
              <span className={`block text-ewg-md font-semibold ${e.atteinte ? "text-primaire" : "text-texte-tertiaire"}`}>{e.titre}</span>
              {e.detail && <span className="mt-0.5 block text-ewg-xs text-texte-secondaire">{e.detail}</span>}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
