"use client";

import { useState, type FormEvent } from "react";
import { ListeChargement, ListeErreur, ListeVide, PastilleStatut } from "@/components/ui/EtatsListe";
import { OverlayChargement } from "@/components/ui/OverlayChargement";
import { apiEnvoyer } from "@/lib/apiFetch";
import { lireReclamationsBoutique, reclamationClose, type ReclamationBoutique } from "@/lib/boutique/types";
import { formatJour } from "@/lib/dates";
import { classesStatut } from "@/lib/statuts";
import { useApi } from "@/lib/useApi";

/**
 * Réclamations visant la boutique. Elle peut donner **sa version des faits**
 * (une fois, tant que le dossier est ouvert) ; l'équipe Ewuang arbitre.
 */
export function ReclamationsBoutique() {
  const r = useApi("/reclamations/boutique/list", lireReclamationsBoutique);
  return (
    <div className="space-y-3">
      <h1 className="text-xl font-bold text-primaire">Réclamations</h1>
      {r.etat === "chargement" && <ListeChargement />}
      {r.etat === "erreur" && <ListeErreur message={r.message} onReessayer={r.recharger} />}
      {r.etat === "ok" && r.donnees.length === 0 && <ListeVide titre="Aucune réclamation" />}
      {r.etat === "ok" && r.donnees.map((rec) => <Carte key={rec.id} rec={rec} onRepondu={r.recharger} />)}
    </div>
  );
}

const MIN_REPONSE = 5;

function Carte({ rec, onRepondu }: { rec: ReclamationBoutique; onRepondu: () => void }) {
  const [texte, setTexte] = useState("");
  const [enCours, setEnCours] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);
  const peutRepondre = !rec.reponseVendeur && !reclamationClose(rec.statut);

  async function repondre(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setEnCours(true);
    setErreur(null);
    const r = await apiEnvoyer(
      `/reclamations/${rec.id}/reponse-vendeur`,
      "PATCH",
      { reponse_vendeur: texte.trim() },
      "Votre réponse n'a pas pu être envoyée.",
    );
    setEnCours(false);
    if (!r.ok) return setErreur(r.message);
    onRepondu();
  }

  return (
    <article className="space-y-2 rounded-2xl bg-white p-4 ring-1 ring-bordure">
      {enCours && <OverlayChargement message="Envoi de votre réponse…" />}
      <header className="flex items-start justify-between gap-2">
        <div>
          <p className="font-semibold">
            {rec.client} · {rec.numeroCommande}
          </p>
          <p className="text-xs text-texte-secondaire">{formatJour(rec.creeLe)}</p>
        </div>
        <PastilleStatut libelle={rec.statut} classes={classesStatut(rec.statut)} />
      </header>
      <p className="whitespace-pre-line text-sm">{rec.description}</p>
      {rec.reponseVendeur && (
        <div className="rounded-lg bg-surface p-3 text-sm">
          <p className="mb-1 text-xs font-semibold text-texte-secondaire">Votre version</p>
          <p className="whitespace-pre-line">{rec.reponseVendeur}</p>
        </div>
      )}
      {rec.reponse && (
        <div className="rounded-lg bg-primaire/5 p-3 text-sm ring-1 ring-primaire/20">
          <p className="mb-1 text-xs font-semibold text-primaire">Décision d&apos;Ewuang</p>
          <p className="whitespace-pre-line">{rec.reponse}</p>
        </div>
      )}
      {peutRepondre && (
        <form onSubmit={repondre} className="space-y-2">
          <label htmlFor={`rep-${rec.id}`} className="block text-sm font-medium">
            Votre version des faits
          </label>
          <textarea
            id={`rep-${rec.id}`}
            rows={3}
            maxLength={2000}
            value={texte}
            onChange={(e) => setTexte(e.target.value)}
            className="w-full rounded-xl border border-bordure p-3 text-base focus:outline-none focus:ring-2 focus:ring-primaire/40"
          />
          {erreur && (
            <p role="alert" className="text-sm text-erreur">
              {erreur}
            </p>
          )}
          <button
            type="submit"
            disabled={texte.trim().length < MIN_REPONSE}
            className="h-11 w-full rounded-xl bg-primaire font-semibold text-white disabled:bg-primaire/40"
          >
            Envoyer ma réponse
          </button>
        </form>
      )}
    </article>
  );
}
