"use client";

import { useState, type FormEvent } from "react";
import { EntreeCarte } from "@/components/animations/EntreeCarte";
import { Chronologie, visuel } from "@/components/apresVente/SuiviRemboursement";
import { FeuilleBas } from "@/components/ui/FeuilleBas";
import { Icone } from "@/components/ui/Icone";
import { ListeChargement, ListeErreur, ListeVide, PastilleStatut } from "@/components/ui/EtatsListe";
import { OverlayChargement } from "@/components/ui/OverlayChargement";
import { afficherToast } from "@/components/ui/Toast";
import { apiEnvoyer } from "@/lib/apiFetch";
import { STATUT_ANNULABLE } from "@/lib/apresVente/types";
import { lireRemboursementsVendeur, type RemboursementVendeur } from "@/lib/boutique/types";
import { formatFcfa } from "@/lib/format";
import { useApi } from "@/lib/useApi";

const MIN_MOTIF = 5;

/**
 * `RemboursementVendeurPage` d'ewg : une carte par demande (commande, statut,
 * client, motif, montant, « À traiter »), la fiche en feuille du bas avec le
 * suivi, et Accepter / Refuser (avec motif) tant que la boutique n'a pas
 * répondu. Sans réponse avant l'échéance, le dossier part à l'arbitrage.
 */
export function RemboursementsVendeur() {
  const r = useApi("/remboursements/vendeur", lireRemboursementsVendeur);
  const [ouverte, setOuverte] = useState<RemboursementVendeur | null>(null);
  const [aRefuser, setARefuser] = useState<RemboursementVendeur | null>(null);
  const [enCours, setEnCours] = useState(false);

  async function decider(rb: RemboursementVendeur, decision: "Acceptée" | "Refusée", motif?: string) {
    setOuverte(null);
    setARefuser(null);
    setEnCours(true);
    const res = await apiEnvoyer(
      `/remboursements/${rb.id}/decision-vendeur`,
      "PATCH",
      decision === "Refusée" ? { decision, motif_vendeur: motif } : { decision },
      "Votre décision n'a pas pu être enregistrée.",
    );
    setEnCours(false);
    if (!res.ok) return afficherToast(res.message);
    afficherToast(decision === "Acceptée" ? "Remboursement accepté — transmis à l'administration" : "Remboursement refusé — transmis à l'administration");
    r.recharger();
  }

  return (
    <>
      {enCours && <OverlayChargement message="Envoi de votre décision..." />}
      {r.etat === "chargement" && <ListeChargement />}
      {r.etat === "erreur" && <ListeErreur message={r.message} onReessayer={r.recharger} />}
      {r.etat === "ok" && r.donnees.length === 0 && (
        <ListeVide titre="Aucune demande de remboursement" icone="inbox_outlined">
          Les demandes de vos clients apparaîtront ici.
        </ListeVide>
      )}
      {r.etat === "ok" && r.donnees.length > 0 && (
        <ul className="fondu-phase space-y-3">
          {r.donnees.map((rb, i) => (
            <li key={rb.id}>
              <EntreeCarte rang={i}>
                <Carte rb={rb} onOuvrir={() => setOuverte(rb)} />
              </EntreeCarte>
            </li>
          ))}
        </ul>
      )}

      <FeuilleBas ouverte={ouverte !== null} onFermer={() => setOuverte(null)} titre={ouverte ? `Commande #${ouverte.numeroCommande}` : "Remboursement"}>
        {ouverte && (
          <>
            <div className="mt-1">
              <PastilleStatut libelle={visuel(ouverte.statut).libelle} classes={visuel(ouverte.statut).classes} />
            </div>
            <div className="mt-4">
              <Chronologie remboursement={ouverte} />
            </div>
            {ouverte.statut === STATUT_ANNULABLE && (
              <div className="mt-2 flex gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setARefuser(ouverte);
                    setOuverte(null);
                  }}
                  className="flex h-12 flex-1 items-center justify-center gap-2 rounded-xl border border-erreur text-ewg-base font-semibold text-erreur"
                >
                  <Icone nom="close" taille={20} />
                  Refuser
                </button>
                <button
                  type="button"
                  onClick={() => void decider(ouverte, "Acceptée")}
                  className="flex h-12 flex-1 items-center justify-center gap-2 rounded-xl bg-succes text-ewg-base font-semibold text-white"
                >
                  <Icone nom="check" taille={20} />
                  Accepter
                </button>
              </div>
            )}
          </>
        )}
      </FeuilleBas>

      {aRefuser && <DialogueRefus onAnnuler={() => setARefuser(null)} onConfirmer={(m) => void decider(aRefuser, "Refusée", m)} />}
    </>
  );
}

/** `_card`. */
function Carte({ rb, onOuvrir }: { rb: RemboursementVendeur; onOuvrir: () => void }) {
  const aTraiter = rb.statut === STATUT_ANNULABLE;
  const v = visuel(rb.statut);
  return (
    <button type="button" onClick={onOuvrir} className={`block w-full rounded-[14px] border bg-white p-4 text-left active:bg-primaire/3 ${aTraiter ? "border-attention/50" : "border-bordure"}`}>
      <span className="flex items-center gap-2">
        <span className="min-w-0 flex-1 truncate text-ewg-lg font-bold text-primaire">Commande #{rb.numeroCommande}</span>
        <PastilleStatut libelle={v.libelle} classes={v.classes} />
      </span>
      <span className="mt-1.5 block truncate text-ewg-sm text-texte-secondaire">Client : {rb.client}</span>
      <span className="mt-2 line-clamp-2 text-ewg-md leading-[1.4] text-texte-secondaire">{rb.motif}</span>
      <span className="mt-2.5 flex items-center gap-1.5">
        <Icone nom="payments_outlined" taille={16} className="text-secondaire" />
        <span className="min-w-0 flex-1 truncate text-ewg-md font-semibold text-primaire">{formatFcfa(rb.montant)}</span>
        {aTraiter ? (
          <span className="text-ewg-sm font-semibold text-attention">À traiter</span>
        ) : (
          <Icone nom="chevron_right_rounded" taille={24} className="text-texte-secondaire" />
        )}
      </span>
    </button>
  );
}

/** `_askRefusMotif` : le motif est transmis au client et à l'administration. */
function DialogueRefus({ onAnnuler, onConfirmer }: { onAnnuler: () => void; onConfirmer: (motif: string) => void }) {
  const [motif, setMotif] = useState("");
  const [erreur, setErreur] = useState<string | null>(null);

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (motif.trim().length < MIN_MOTIF) return setErreur(`Au moins ${MIN_MOTIF} caractères`);
    onConfirmer(motif.trim());
  }

  return (
    <div role="dialog" aria-modal="true" aria-labelledby="titre-refus" className="fondu-phase fixed inset-0 z-60 flex items-center justify-center bg-black/54 px-6">
      <form onSubmit={handleSubmit} noValidate className="w-full max-w-md rounded-[28px] bg-white p-6">
        <h2 id="titre-refus" className="text-ewg-xxl font-semibold text-primaire">
          Motif du refus
        </h2>
        <label htmlFor="motif-refus" className="sr-only">
          Motif du refus
        </label>
        <textarea
          id="motif-refus"
          autoFocus
          rows={4}
          maxLength={2000}
          value={motif}
          onChange={(e) => {
            setMotif(e.target.value);
            setErreur(null);
          }}
          placeholder="Expliquez pourquoi vous refusez le remboursement…"
          className={`mt-4 w-full resize-none rounded-md border p-3 text-base text-primaire focus:border-primaire focus:outline-none ${erreur ? "border-erreur" : "border-gray-400"}`}
        />
        {erreur && (
          <p role="alert" className="text-ewg-sm text-erreur">
            {erreur}
          </p>
        )}
        <div className="mt-5 flex justify-end gap-2">
          <button type="button" onClick={onAnnuler} className="rounded-full px-4 py-2.5 text-ewg-base font-semibold text-primaire hover:bg-primaire/5">
            Annuler
          </button>
          <button type="submit" className="rounded-full bg-erreur px-5 py-2.5 text-ewg-base font-semibold text-white">
            Confirmer le refus
          </button>
        </div>
      </form>
    </div>
  );
}
