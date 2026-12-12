"use client";

import { useState } from "react";
import { ListeChargement, ListeErreur, ListeVide, PastilleStatut } from "@/components/ui/EtatsListe";
import { OverlayChargement } from "@/components/ui/OverlayChargement";
import { apiEnvoyer } from "@/lib/apiFetch";
import { lireRemboursements, STATUT_ANNULABLE, type Remboursement } from "@/lib/apresVente/types";
import { formatJour } from "@/lib/dates";
import { formatFcfa } from "@/lib/format";
import { classesStatut } from "@/lib/statuts";
import { useApi } from "@/lib/useApi";

export function ListeRemboursements() {
  const r = useApi("/remboursements/user", lireRemboursements);
  const [aConfirmer, setAConfirmer] = useState<string | null>(null);
  const [enCours, setEnCours] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);

  async function annuler(id: string) {
    setEnCours(true);
    setErreur(null);
    const res = await apiEnvoyer(`/remboursements/${id}/annuler`, "PATCH", undefined, "La demande n'a pas pu être retirée.");
    setEnCours(false);
    setAConfirmer(null);
    if (!res.ok) return setErreur(res.message);
    r.recharger();
  }

  return (
    <main className="mx-auto w-full max-w-3xl flex-1 space-y-3 px-4 py-4">
      {enCours && <OverlayChargement message="Retrait de la demande…" />}
      {erreur && (
        <p role="alert" className="rounded-xl bg-erreur/10 px-4 py-3 text-sm text-erreur">
          {erreur}
        </p>
      )}
      {r.etat === "chargement" && <ListeChargement />}
      {r.etat === "erreur" && <ListeErreur message={r.message} onReessayer={r.recharger} />}
      {r.etat === "ok" && r.donnees.length === 0 && (
        <ListeVide titre="Aucune demande de remboursement">
          Vous pouvez en faire une depuis une commande payée, dans Mes commandes.
        </ListeVide>
      )}
      {r.etat === "ok" &&
        r.donnees.map((rb) => (
          <CarteRemboursement
            key={rb.id}
            rb={rb}
            confirmation={aConfirmer === rb.id}
            onDemanderAnnulation={() => setAConfirmer(rb.id)}
            onAbandonner={() => setAConfirmer(null)}
            onConfirmer={() => annuler(rb.id)}
          />
        ))}
    </main>
  );
}

type Props = {
  rb: Remboursement;
  confirmation: boolean;
  onDemanderAnnulation: () => void;
  onAbandonner: () => void;
  onConfirmer: () => void;
};

function CarteRemboursement({ rb, confirmation, onDemanderAnnulation, onAbandonner, onConfirmer }: Props) {
  return (
    <article className="space-y-2 rounded-2xl bg-white p-4 ring-1 ring-bordure">
      <header className="flex items-start justify-between gap-2">
        <div>
          <p className="font-semibold">
            {rb.boutique} · {rb.numeroCommande}
          </p>
          <p className="text-xs text-texte-secondaire">{formatJour(rb.creeLe)}</p>
        </div>
        <PastilleStatut libelle={rb.statut} classes={classesStatut(rb.statut)} />
      </header>
      <p className="text-sm">
        Montant demandé : <strong className="tabular-nums">{formatFcfa(rb.montant)}</strong>
        {rb.montantAccorde !== null && (
          <>
            {" "}
            · accordé : <strong className="tabular-nums text-succes">{formatFcfa(rb.montantAccorde)}</strong>
          </>
        )}
      </p>
      <p className="whitespace-pre-line text-sm text-texte-secondaire">{rb.motif}</p>
      {rb.motifVendeur && (
        <div className="rounded-lg bg-surface p-3 text-sm">
          <p className="mb-1 text-xs font-semibold text-texte-secondaire">Réponse de la boutique</p>
          <p className="whitespace-pre-line">{rb.motifVendeur}</p>
        </div>
      )}
      {rb.conclusion && (
        <div className="rounded-lg bg-primaire/5 p-3 text-sm ring-1 ring-primaire/20">
          <p className="mb-1 text-xs font-semibold text-primaire">Décision d&apos;Ewuang</p>
          <p className="whitespace-pre-line">{rb.conclusion}</p>
        </div>
      )}
      {rb.statut === STATUT_ANNULABLE &&
        (confirmation ? (
          // Confirmation intégrée plutôt qu'une boîte de dialogue système.
          <div className="flex flex-wrap items-center gap-2 rounded-lg bg-erreur/5 p-3 text-sm">
            <span className="flex-1">Retirer cette demande ?</span>
            <button type="button" onClick={onAbandonner} className="rounded-lg px-3 py-2 font-semibold text-texte-secondaire">
              Non
            </button>
            <button type="button" onClick={onConfirmer} className="rounded-lg bg-erreur px-3 py-2 font-semibold text-white">
              Oui, retirer
            </button>
          </div>
        ) : (
          <button type="button" onClick={onDemanderAnnulation} className="text-sm font-semibold text-erreur hover:underline">
            Retirer ma demande
          </button>
        ))}
    </article>
  );
}
