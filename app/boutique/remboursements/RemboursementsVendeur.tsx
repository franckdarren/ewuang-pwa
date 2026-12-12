"use client";

import { useState } from "react";
import { ListeChargement, ListeErreur, ListeVide, PastilleStatut } from "@/components/ui/EtatsListe";
import { OverlayChargement } from "@/components/ui/OverlayChargement";
import { apiEnvoyer } from "@/lib/apiFetch";
import { lireRemboursementsVendeur, type RemboursementVendeur } from "@/lib/boutique/types";
import { formatJour, formatJourHeure } from "@/lib/dates";
import { formatFcfa } from "@/lib/format";
import { classesStatut } from "@/lib/statuts";
import { useApi } from "@/lib/useApi";

const MIN_MOTIF = 5;

/**
 * Demandes de remboursement visant la boutique. Tant qu'elle n'a pas répondu
 * (« En attente réponse vendeur »), elle accepte ou refuse avec un motif ;
 * sans réponse avant l'échéance, le dossier part à l'arbitrage d'Ewuang.
 */
export function RemboursementsVendeur() {
  const r = useApi("/remboursements/vendeur", lireRemboursementsVendeur);
  return (
    <div className="space-y-3">
      <h1 className="text-xl font-bold text-primaire">Remboursements</h1>
      {r.etat === "chargement" && <ListeChargement />}
      {r.etat === "erreur" && <ListeErreur message={r.message} onReessayer={r.recharger} />}
      {r.etat === "ok" && r.donnees.length === 0 && <ListeVide titre="Aucune demande de remboursement" />}
      {r.etat === "ok" && r.donnees.map((rb) => <Carte key={rb.id} rb={rb} onDecide={r.recharger} />)}
    </div>
  );
}

function Carte({ rb, onDecide }: { rb: RemboursementVendeur; onDecide: () => void }) {
  const [mode, setMode] = useState<"repos" | "accepter" | "refuser">("repos");
  const [motif, setMotif] = useState("");
  const [enCours, setEnCours] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);
  const enAttente = rb.statut === "En attente réponse vendeur";

  async function decider(decision: "Acceptée" | "Refusée") {
    setEnCours(true);
    setErreur(null);
    const r = await apiEnvoyer(
      `/remboursements/${rb.id}/decision-vendeur`,
      "PATCH",
      decision === "Refusée" ? { decision, motif_vendeur: motif.trim() } : { decision },
      "Votre décision n'a pas pu être enregistrée.",
    );
    setEnCours(false);
    if (!r.ok) return setErreur(r.message);
    onDecide();
  }

  return (
    <article className="space-y-2 rounded-2xl bg-white p-4 ring-1 ring-bordure">
      {enCours && <OverlayChargement message="Enregistrement de votre décision…" />}
      <header className="flex items-start justify-between gap-2">
        <div>
          <p className="font-semibold">
            {rb.client} · {rb.numeroCommande}
          </p>
          <p className="text-xs text-texte-secondaire">{formatJour(rb.creeLe)}</p>
        </div>
        <PastilleStatut libelle={rb.statut} classes={classesStatut(rb.statut)} />
      </header>
      <p className="text-sm">
        Montant demandé : <strong className="tabular-nums">{formatFcfa(rb.montant)}</strong>
      </p>
      <p className="whitespace-pre-line text-sm text-texte-secondaire">{rb.motif}</p>
      {rb.decision && (
        <p className="rounded-lg bg-surface p-3 text-sm">
          Votre décision : <strong>{rb.decision}</strong>
          {rb.motifVendeur ? ` — ${rb.motifVendeur}` : ""}
        </p>
      )}
      {enAttente && rb.echeance && (
        <p className="text-sm font-medium text-[#8a5300]">Répondez avant le {formatJourHeure(rb.echeance)}.</p>
      )}

      {enAttente && mode === "repos" && (
        <div className="grid grid-cols-2 gap-2">
          <button type="button" onClick={() => setMode("refuser")} className="h-11 rounded-xl font-semibold text-erreur ring-1 ring-erreur/40">
            Refuser
          </button>
          <button type="button" onClick={() => setMode("accepter")} className="h-11 rounded-xl bg-primaire font-semibold text-white">
            Accepter
          </button>
        </div>
      )}

      {enAttente && mode === "accepter" && (
        <div className="space-y-2 rounded-xl bg-succes/5 p-3 ring-1 ring-succes/30">
          <p className="text-sm">
            Vous acceptez la demande de <strong>{formatFcfa(rb.montant)}</strong>. Le dossier est transmis à
            l&apos;équipe Ewuang, qui valide le remboursement.
          </p>
          <div className="grid grid-cols-2 gap-2">
            <button type="button" onClick={() => setMode("repos")} className="h-11 rounded-xl font-semibold text-texte-secondaire ring-1 ring-bordure">
              Annuler
            </button>
            <button type="button" onClick={() => decider("Acceptée")} className="h-11 rounded-xl bg-succes font-semibold text-white">
              Confirmer
            </button>
          </div>
        </div>
      )}

      {enAttente && mode === "refuser" && (
        <div className="space-y-2 rounded-xl bg-erreur/5 p-3 ring-1 ring-erreur/30">
          <label htmlFor={`motif-${rb.id}`} className="block text-sm font-medium">
            Motif du refus (transmis au client et à Ewuang)
          </label>
          <textarea
            id={`motif-${rb.id}`}
            rows={3}
            maxLength={2000}
            value={motif}
            onChange={(e) => setMotif(e.target.value)}
            className="w-full rounded-xl border border-bordure p-3 text-base focus:outline-none focus:ring-2 focus:ring-primaire/40"
          />
          <div className="grid grid-cols-2 gap-2">
            <button type="button" onClick={() => setMode("repos")} className="h-11 rounded-xl font-semibold text-texte-secondaire ring-1 ring-bordure">
              Annuler
            </button>
            <button
              type="button"
              onClick={() => decider("Refusée")}
              disabled={motif.trim().length < MIN_MOTIF}
              className="h-11 rounded-xl bg-erreur font-semibold text-white disabled:bg-erreur/40"
            >
              Refuser
            </button>
          </div>
        </div>
      )}

      {erreur && (
        <p role="alert" className="text-sm text-erreur">
          {erreur}
        </p>
      )}
    </article>
  );
}
