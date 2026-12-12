"use client";

import Image from "next/image";
import { useState, type FormEvent } from "react";
import { PastilleStatut } from "@/components/ui/EtatsListe";
import { OverlayChargement } from "@/components/ui/OverlayChargement";
import { apiEnvoyer } from "@/lib/apiFetch";
import type { CommandeBoutique } from "@/lib/boutique/types";
import { formatJourHeure } from "@/lib/dates";
import { formatFcfa } from "@/lib/format";
import { classesStatut, statutRemise } from "@/lib/statuts";

type Props = { commande: CommandeBoutique; onChange: () => void };

/**
 * Une commande reçue et les gestes permis par `TRANSITIONS_BOUTIQUE`
 * (commandes/[id]/update-status.ts) : préparer → prête, et retour en
 * préparation. En retrait, la remise exige le code du client (`/remettre`) —
 * seul chemin vers « Livrée », vérifié côté serveur (5 échecs = blocage).
 */
export function CarteCommandeBoutique({ commande: c, onChange }: Props) {
  const [enCours, setEnCours] = useState<string | null>(null);
  const [erreur, setErreur] = useState<string | null>(null);
  const [succes, setSucces] = useState<string | null>(null);
  const [code, setCode] = useState("");
  const statut = statutRemise(c.statut, !c.livrable);
  const total = c.lignes.reduce((t, l) => t + l.prixUnitaire * l.quantite, 0);
  const telephone = c.client?.telephone?.replace(/[^\d+]/g, "");

  async function changerStatut(nouveau: "Prête pour livraison" | "En préparation", message: string) {
    setErreur(null);
    setEnCours(message);
    const r = await apiEnvoyer(`/commandes/${c.id}/update-status`, "PATCH", { statut: nouveau }, "Le statut n'a pas pu être changé.");
    setEnCours(null);
    if (!r.ok) return setErreur(r.message);
    onChange();
  }

  async function remettre(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErreur(null);
    setEnCours("Vérification du code…");
    const r = await apiEnvoyer(`/commandes/${c.id}/remettre`, "POST", { code }, "La remise n'a pas pu être enregistrée.");
    setEnCours(null);
    setCode("");
    if (!r.ok) return setErreur(r.message);
    setSucces("Commande remise au client.");
    onChange();
  }

  return (
    <article className="space-y-3 rounded-2xl bg-white p-4 ring-1 ring-bordure">
      {enCours && <OverlayChargement message={enCours} />}
      <header className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="font-semibold">{c.numero}</p>
          <p className="text-xs text-texte-secondaire">
            {formatJourHeure(c.creeLe)} · {c.livrable ? "Livraison" : "Retrait en boutique"}
          </p>
        </div>
        <PastilleStatut libelle={statut} classes={classesStatut(statut)} />
      </header>

      <ul className="space-y-2">
        {c.lignes.map((l, i) => (
          <li key={`${l.articleId}-${i}`} className="flex items-center gap-3">
            <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-lg bg-surface">
              {l.image && <Image src={l.image} alt="" fill sizes="48px" className="object-cover" />}
            </div>
            <div className="min-w-0 flex-1 text-sm">
              <p className="truncate font-medium">{l.nom}</p>
              {l.variation && <p className="text-xs text-texte-secondaire">{l.variation}</p>}
            </div>
            <span className="rounded-lg bg-surface px-2 py-1 text-sm font-bold tabular-nums">× {l.quantite}</span>
          </li>
        ))}
      </ul>

      <div className="flex items-center justify-between border-t border-bordure pt-2 text-sm">
        <span className="text-texte-secondaire">Montant des articles</span>
        <span className="font-bold tabular-nums text-primaire">{formatFcfa(total)}</span>
      </div>

      {(c.client || c.commentaire || (c.livrable && c.adresse)) && (
        <div className="space-y-1 rounded-lg bg-surface p-3 text-sm">
          {c.client && (
            <p>
              Client : <strong>{c.client.nom}</strong>
              {telephone && (
                <>
                  {" · "}
                  <a href={`tel:${telephone}`} className="font-semibold text-primaire underline">
                    {c.client.telephone}
                  </a>
                </>
              )}
            </p>
          )}
          {c.livrable && c.adresse && <p className="text-texte-secondaire">{c.adresse}</p>}
          {c.commentaire && <p className="italic text-texte-secondaire">« {c.commentaire} »</p>}
        </div>
      )}

      {c.statut === "En préparation" && (
        <button
          type="button"
          onClick={() => changerStatut("Prête pour livraison", "Mise à jour…")}
          className="h-12 w-full rounded-xl bg-primaire font-semibold text-white active:scale-[0.98]"
        >
          {c.livrable ? "Marquer prête pour le livreur" : "Marquer prête pour le retrait"}
        </button>
      )}

      {c.statut === "Prête pour livraison" && !c.livrable && (
        <form onSubmit={remettre} className="space-y-2 rounded-xl bg-primaire/5 p-3 ring-1 ring-primaire/20">
          <label htmlFor={`code-${c.id}`} className="block text-sm font-semibold text-primaire">
            Code de retrait donné par le client
          </label>
          <div className="flex gap-2">
            <input
              id={`code-${c.id}`}
              inputMode="numeric"
              autoComplete="off"
              pattern="\d{4}"
              maxLength={4}
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 4))}
              className="h-12 w-32 rounded-xl border border-bordure bg-white text-center font-mono text-2xl tracking-[0.4em] focus:outline-none focus:ring-2 focus:ring-primaire/40"
            />
            <button
              type="submit"
              disabled={code.length !== 4}
              className="h-12 flex-1 rounded-xl bg-primaire font-semibold text-white disabled:bg-primaire/40"
            >
              Remettre la commande
            </button>
          </div>
        </form>
      )}

      {c.statut === "Prête pour livraison" && (
        <button
          type="button"
          onClick={() => changerStatut("En préparation", "Mise à jour…")}
          className="text-sm font-semibold text-texte-secondaire hover:underline"
        >
          Remettre en préparation
        </button>
      )}

      {erreur && (
        <p role="alert" className="rounded-lg bg-erreur/10 px-3 py-2 text-sm text-erreur">
          {erreur}
        </p>
      )}
      {succes && (
        <p role="status" className="rounded-lg bg-succes/10 px-3 py-2 text-sm text-succes">
          {succes}
        </p>
      )}
    </article>
  );
}
