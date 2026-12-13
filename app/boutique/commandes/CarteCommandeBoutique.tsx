"use client";

import Image from "next/image";
import { useState, type FormEvent, type ReactNode } from "react";
import { Icone, type NomIcone } from "@/components/ui/Icone";
import { OverlayChargement } from "@/components/ui/OverlayChargement";
import { afficherToast } from "@/components/ui/Toast";
import { apiEnvoyer } from "@/lib/apiFetch";
import type { CommandeBoutique } from "@/lib/boutique/types";
import { formatJour } from "@/lib/dates";
import { formatFcfa } from "@/lib/format";
import { statutRemise } from "@/lib/statuts";

type Props = { commande: CommandeBoutique; onChange: () => void };

/**
 * Détail d'une commande reçue (`CommandeDetailView` d'ewg) : lignes
 * d'information à icône, progression étape par étape, articles. Les gestes
 * sont ceux de `TRANSITIONS_BOUTIQUE` (commandes/[id]/update-status.ts) :
 * préparer → prête, et retour en préparation. En retrait, la remise exige le
 * code du client (`/remettre`) — seul chemin vers « Livrée », vérifié côté
 * serveur (5 échecs = blocage).
 */
export function CarteCommandeBoutique({ commande: c, onChange }: Props) {
  const [enCours, setEnCours] = useState<string | null>(null);
  const [code, setCode] = useState("");
  const total = c.lignes.reduce((t, l) => t + l.prixUnitaire * l.quantite, 0);
  const telephone = c.client?.telephone?.replace(/[^\d+]/g, "");

  async function changerStatut(nouveau: "Prête pour livraison" | "En préparation") {
    setEnCours("Mise à jour...");
    const r = await apiEnvoyer(`/commandes/${c.id}/update-status`, "PATCH", { statut: nouveau }, "Le statut n'a pas pu être changé.");
    setEnCours(null);
    afficherToast(r.ok ? "Statut mis à jour" : r.message);
    if (r.ok) onChange();
  }

  async function remettre(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setEnCours("Vérification du code...");
    const r = await apiEnvoyer(`/commandes/${c.id}/remettre`, "POST", { code }, "La remise n'a pas pu être enregistrée.");
    setEnCours(null);
    setCode("");
    afficherToast(r.ok ? "Commande remise au client." : r.message);
    if (r.ok) onChange();
  }

  return (
    <div className="mt-2">
      {enCours && <OverlayChargement message={enCours} />}

      <Info icone="confirmation_number" libelle="Numéro">
        {c.numero}
      </Info>
      <Filet />
      <Progression statut={c.statut} livrable={c.livrable} />

      {c.statut === "En préparation" && (
        <button
          type="button"
          onClick={() => void changerStatut("Prête pour livraison")}
          className="mt-4 flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-primaire text-ewg-base font-semibold text-white active:scale-[0.98]"
        >
          <Icone nom="check_rounded" taille={20} />
          {c.livrable ? "Marquer prête pour le livreur" : "Marquer prête pour le retrait"}
        </button>
      )}

      {c.statut === "Prête pour livraison" && !c.livrable && (
        <form onSubmit={remettre} className="mt-4 rounded-xl bg-primaire/5 p-3.5 ring-1 ring-primaire/15">
          <label htmlFor={`code-${c.id}`} className="block text-ewg-md font-semibold text-primaire">
            Constater la remise
          </label>
          <p className="mt-1 text-ewg-sm text-texte-secondaire">Demandez au client le code à quatre chiffres reçu lorsque sa commande était prête.</p>
          <div className="mt-2.5 flex gap-2">
            <input
              id={`code-${c.id}`}
              inputMode="numeric"
              autoComplete="off"
              pattern="\d{4}"
              maxLength={4}
              placeholder="Code"
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 4))}
              className="h-12 w-32 rounded-xl border border-gray-200 bg-[#f9fafb] text-center font-mono text-ewg-xxxl tracking-[0.4em] text-primaire focus:border-secondaire focus:outline-none"
            />
            <button type="submit" disabled={code.length !== 4} className="h-12 flex-1 rounded-xl bg-primaire text-ewg-base font-semibold text-white disabled:bg-primaire/40">
              Valider la remise
            </button>
          </div>
        </form>
      )}

      {c.statut === "Prête pour livraison" && (
        <button type="button" onClick={() => void changerStatut("En préparation")} className="mt-3 flex min-h-11 items-center gap-1.5 text-ewg-md font-semibold text-texte-secondaire">
          <Icone nom="edit_outlined" taille={16} />
          Remettre en préparation
        </button>
      )}

      <Filet />
      <Info icone="attach_money" libelle="Total" gras>
        {formatFcfa(total)}
      </Info>
      {c.client && (
        <>
          <Filet />
          <Info icone="person_outline_rounded" libelle="Client">
            {c.client.nom}
            {telephone && (
              <a href={`tel:${telephone}`} className="mt-0.5 block font-semibold text-secondaire-fonce underline">
                {c.client.telephone}
              </a>
            )}
          </Info>
        </>
      )}
      {c.commentaire && (
        <>
          <Filet />
          <Info icone="comment" libelle="Commentaire">
            {c.commentaire}
          </Info>
        </>
      )}
      <Filet />
      <Info icone="local_shipping" libelle="Mode de remise">
        {c.livrable ? "Livraison" : "Retrait en boutique"}
        {c.livrable && c.adresse && <span className="mt-0.5 block text-ewg-md font-normal text-texte-secondaire">{c.adresse}</span>}
      </Info>
      <Filet />
      <Info icone="calendar_today" libelle="Créée le">
        {formatJour(c.creeLe)}
      </Info>
      <Filet />

      <h3 className="titre-section mt-2 text-primaire">Articles</h3>
      <ul className="mt-3 space-y-2.5">
        {c.lignes.map((l, i) => (
          <li key={`${l.articleId}-${i}`} className="flex gap-3 rounded-xl border border-bordure bg-white p-3">
            <span className="relative flex h-15 w-15 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-surface text-texte-secondaire">
              {l.image ? <Image src={l.image} alt="" fill sizes="60px" className="object-cover" /> : <Icone nom="image_not_supported" taille={22} />}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-ewg-lg font-semibold text-primaire">{l.nom}</span>
              {l.variation && (
                <span className="mt-1 inline-block max-w-full truncate rounded-md bg-secondaire/18 px-2 py-0.75 text-ewg-sm font-semibold text-secondaire-fonce">{l.variation}</span>
              )}
              <span className="mt-1 block text-ewg-md text-texte-secondaire">Quantité : {l.quantite}</span>
              <span className="block text-ewg-md text-texte-secondaire">Prix unitaire : {formatFcfa(l.prixUnitaire)}</span>
              <span className="block text-ewg-md font-semibold text-primaire">Total : {formatFcfa(l.quantite * l.prixUnitaire)}</span>
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** `_buildInfoRow`. */
function Info({ icone, libelle, gras = false, children }: { icone: NomIcone; libelle: string; gras?: boolean; children: ReactNode }) {
  return (
    <div className="flex items-start gap-3 py-1">
      <Icone nom={icone} taille={24} className="shrink-0 text-primaire" />
      <div className="min-w-0 flex-1">
        <p className="text-ewg-md text-texte-secondaire">{libelle}</p>
        <div className={`text-ewg-base text-primaire ${gras ? "font-bold" : "font-medium"}`}>{children}</div>
      </div>
    </div>
  );
}

function Filet() {
  return <hr className="my-3 border-bordure" />;
}

/**
 * `_buildTimeline` : une pastille par étape (verte franchie, turquoise
 * courante, grise à venir), reliées par un trait. En retrait, l'étape « En
 * cours de livraison » n'existe pas et « Prête » se dit « Prête pour retrait ».
 */
function Progression({ statut, livrable }: { statut: string; livrable: boolean }) {
  const etapes = livrable
    ? ["En attente", "En préparation", "Prête pour livraison", "En cours de livraison", "Livrée"]
    : ["En attente", "En préparation", "Prête pour livraison", "Livrée"];
  const courante = etapes.findIndex((e) => e.toLowerCase() === statut.toLowerCase());

  if (statut === "Annulée") {
    return (
      <div className="mt-1">
        <p className="text-ewg-lg font-semibold text-primaire">Progression</p>
        <p className="mt-4 flex items-center gap-3 rounded-xl bg-erreur/10 p-3 text-ewg-lg font-semibold text-erreur">
          <Icone nom="cancel_rounded" taille={24} />
          Commande annulée
        </p>
      </div>
    );
  }

  return (
    <div className="mt-1">
      <p className="flex items-center">
        <span className="flex-1 text-ewg-lg font-semibold text-primaire">Progression</span>
        {courante >= 0 && (
          <span className="text-ewg-sm text-texte-secondaire">
            Étape {courante + 1} sur {etapes.length}
          </span>
        )}
      </p>
      <ol className="mt-4">
        {etapes.map((e, i) => {
          const faite = i <= courante;
          const enCours = i === courante;
          const derniere = i === etapes.length - 1;
          return (
            <li key={e} className="flex gap-3.5">
              <span className="flex flex-col items-center">
                <span
                  className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${
                    enCours ? "bg-secondaire text-white shadow-[0_2px_8px_rgb(131_203_204/0.4)]" : faite ? "bg-succes text-white" : "bg-texte-secondaire/15 text-texte-secondaire/50"
                  }`}
                >
                  <Icone nom={faite ? "check_rounded" : "radio_button_unchecked_rounded"} taille={16} />
                </span>
                {!derniere && <span className={`my-1 w-0.75 flex-1 rounded-sm ${i < courante ? "bg-succes" : "bg-texte-secondaire/25"}`} />}
              </span>
              <span
                className={`pt-1 text-ewg-md ${derniere ? "" : "pb-4.5"} ${
                  enCours ? "font-bold text-secondaire-fonce" : faite ? "font-medium text-primaire" : "font-medium text-texte-secondaire/70"
                }`}
              >
                {statutRemise(e, !livrable)}
              </span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
