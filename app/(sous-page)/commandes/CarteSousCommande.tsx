"use client";

import Link from "next/link";
import { useState } from "react";
import { Icone } from "@/components/ui/Icone";
import { PastilleStatut } from "@/components/ui/EtatsListe";
import { STATUTS_REMBOURSABLES } from "@/lib/apresVente/types";
import { codeReception, type SousCommande } from "@/lib/commandes/types";
import { dernierJourRetrait, echeanceRetrait } from "@/lib/dates";
import { formatFcfa } from "@/lib/format";
import { classesStatut, statutRemise } from "@/lib/statuts";

type Props = { sous: SousCommande; titreParDefaut: string; ouvert: boolean };

/**
 * `_buildSousCommandeTile` d'ewg : tuile dépliable grise arrondie 14 (nom de
 * la boutique + pastille), lignes d'articles blanches, sous-total, retrait ou
 * livraison, puis les deux recours (réclamation, remboursement).
 */
export function CarteSousCommande({ sous, titreParDefaut, ouvert }: Props) {
  const statut = statutRemise(sous.statut, !sous.livrable);
  const code = codeReception(sous.livraison);
  const termine = ["Livrée", "Annulée", "Remboursée"].includes(sous.statut);
  const sousTotal = sous.lignes.reduce((n, l) => n + l.prixUnitaire * l.quantite, 0);
  const nb = sous.lignes.length;

  return (
    <details open={ouvert} className="group rounded-[14px] border border-gray-200 bg-[#f9fafb]">
      <summary className="flex min-h-14 cursor-pointer list-none items-center gap-2 px-3.5 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primaire [&::-webkit-details-marker]:hidden">
        <span className="min-w-0 flex-1 truncate text-ewg-base font-bold text-primaire">{sous.boutique?.nom ?? titreParDefaut}</span>
        <PastilleStatut libelle={statut} classes={classesStatut(sous.statut)} />
        <Icone nom="expand_more_rounded" taille={24} className="shrink-0 text-primaire/60 transition-transform duration-200 group-open:rotate-180" />
      </summary>

      <div className="px-3.5 pb-3.5">
        <ul className="space-y-2">
          {sous.lignes.map((l, i) => (
            <li key={`${l.articleId}-${i}`} className="flex items-center gap-3 rounded-[10px] border border-gray-100 bg-white p-3 text-ewg-md text-primaire">
              <span className="min-w-0 flex-1">
                {l.nom}
                {l.variation && <span className="text-texte-secondaire"> · {l.variation}</span>}
                {l.quantite > 1 && <span className="font-bold text-texte-secondaire/90">{`  × ${l.quantite}`}</span>}
              </span>
              <span className="shrink-0 font-semibold tabular-nums">{formatFcfa(l.prixUnitaire * l.quantite)}</span>
            </li>
          ))}
        </ul>
        <p className="flex items-center justify-between py-1.5">
          <span className="text-ewg-sm text-texte-secondaire">
            Sous-total · {nb} article{nb > 1 ? "s" : ""}
          </span>
          <span className="text-ewg-md font-bold text-primaire">{formatFcfa(sousTotal)}</span>
        </p>

        {!sous.livrable && <CarteRetrait sous={sous} />}

        {sous.livrable && !sous.livraison && (
          <p className="mt-2 flex items-center gap-2 rounded-xl bg-secondaire/6 p-3.5 text-ewg-md text-texte-secondaire">
            <Icone nom="hourglass_empty_rounded" taille={18} className="text-secondaire/60" />
            Livraison en cours de préparation
          </p>
        )}

        {sous.livrable && sous.livraison && (
          <div className="mt-2 space-y-2 rounded-xl bg-white p-3.5 text-ewg-md ring-1 ring-gray-100">
            <p className="flex items-center justify-between gap-2">
              <span className="flex items-center gap-1.5 font-semibold text-primaire">
                <Icone nom="local_shipping_outlined" taille={16} />
                Livraison
              </span>
              <PastilleStatut libelle={sous.livraison.statut} classes={classesStatut(sous.livraison.statut)} />
            </p>
            {(sous.livraison.adresse || sous.livraison.ville) && (
              <p className="flex items-start gap-1.5 text-texte-secondaire">
                <Icone nom="location_on_outlined" taille={16} className="mt-0.5 shrink-0" />
                {[sous.livraison.adresse, sous.livraison.ville].filter(Boolean).join(", ")}
              </p>
            )}
            {code && (
              <div className="rounded-xl bg-primaire p-3.5 text-white">
                <p className="text-ewg-sm text-white/80">Code à donner au livreur à la remise du colis</p>
                <p className="mt-1 font-mono text-ewg-display font-bold tracking-[0.3em]">{code}</p>
              </div>
            )}
          </div>
        )}

        {(!termine || sous.statut === "Livrée") && (
          <div className="mt-3 space-y-2">
            <Link
              href={`/reclamations/nouvelle?commande=${sous.id}&numero=${encodeURIComponent(sous.numero)}${!sous.livrable && sous.preteAt ? `&prete=${encodeURIComponent(sous.preteAt)}` : ""}`}
              className="flex min-h-11 items-center justify-center gap-2 rounded-xl border border-erreur/40 text-ewg-md font-semibold text-erreur"
            >
              <Icone nom="report_problem_outlined" taille={18} />
              Signaler un problème sur ce colis
            </Link>
            {STATUTS_REMBOURSABLES.includes(sous.statut) && (
              <Link
                href={`/remboursements/nouveau?commande=${sous.id}&numero=${encodeURIComponent(sous.numero)}`}
                className="flex min-h-11 items-center justify-center gap-2 rounded-xl border border-primaire/40 text-ewg-md font-semibold text-primaire"
              >
                <Icone nom="account_balance_wallet_outlined" taille={18} />
                Demander un remboursement
              </Link>
            )}
          </div>
        )}
      </div>
    </details>
  );
}

/** Retrait en boutique : le code à présenter, où aller, et jusqu'à quand. */
function CarteRetrait({ sous }: { sous: SousCommande }) {
  // Heure lue une fois à l'affichage : un rendu doit rester pur.
  const [maintenant] = useState(() => Date.now());
  const echeance = echeanceRetrait(sous.preteAt);
  const depasse = echeance !== null && echeance.getTime() < maintenant;
  const b = sous.boutique;
  const telephone = b?.telephone?.replace(/[^\d+]/g, "");

  if (sous.statut === "Livrée") {
    return (
      <p className="mt-2 flex items-center gap-2 rounded-xl bg-succes/10 p-3.5 text-ewg-md font-medium text-succes">
        <Icone nom="done_all_rounded" taille={18} />
        Commande retirée en boutique.
      </p>
    );
  }

  return (
    <div className="mt-2 space-y-2 rounded-xl bg-primaire/5 p-3.5 text-ewg-md ring-1 ring-primaire/15">
      {sous.codeRetrait ? (
        <div>
          <p className="text-ewg-sm text-texte-secondaire">Code de retrait à présenter à la boutique</p>
          <p className="mt-1 font-mono text-ewg-display font-bold tracking-[0.3em] text-primaire">{sous.codeRetrait}</p>
        </div>
      ) : (
        <p className="text-texte-secondaire">Vous recevrez votre code de retrait dès que la boutique aura préparé votre commande.</p>
      )}
      {echeance && (
        <p className={depasse ? "font-semibold text-erreur" : "font-medium text-primaire"}>
          {depasse ? "Délai de retrait dépassé depuis le " : "À retirer au plus tard le "}
          {dernierJourRetrait(echeance)}
        </p>
      )}
      {b?.adresse && (
        <p className="flex items-start gap-1.5 text-primaire">
          <Icone nom="location_on_outlined" taille={16} className="mt-0.5 shrink-0" />
          {b.adresse}
        </p>
      )}
      {b?.ouverture && b.fermeture && (
        <p className="flex items-center gap-1.5 text-texte-secondaire">
          <Icone nom="schedule_rounded" taille={16} />
          Ouvert de {b.ouverture} à {b.fermeture}
        </p>
      )}
      {telephone && (
        <a href={`tel:${telephone}`} className="flex items-center gap-1.5 font-semibold text-primaire underline">
          <Icone nom="phone_outlined" taille={16} />
          Appeler la boutique ({b?.telephone})
        </a>
      )}
    </div>
  );
}
