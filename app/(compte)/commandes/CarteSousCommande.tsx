"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { PastilleStatut } from "@/components/ui/EtatsListe";
import { STATUTS_REMBOURSABLES } from "@/lib/apresVente/types";
import { codeReception, type SousCommande } from "@/lib/commandes/types";
import { dernierJourRetrait, echeanceRetrait } from "@/lib/dates";
import { formatFcfa } from "@/lib/format";
import { classesStatut, statutRemise } from "@/lib/statuts";

/** Une boutique d'un panier : articles, puis code de retrait ou suivi de livraison. */
export function CarteSousCommande({ sous }: { sous: SousCommande }) {
  const statut = statutRemise(sous.statut, !sous.livrable);
  const code = codeReception(sous.livraison);
  const termine = ["Livrée", "Annulée", "Remboursée"].includes(sous.statut);

  return (
    <article className="rounded-xl bg-white p-3 ring-1 ring-bordure">
      <header className="mb-2 flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="truncate font-semibold text-texte">{sous.boutique?.nom ?? "Boutique"}</p>
          <p className="text-xs text-texte-secondaire">{sous.numero}</p>
        </div>
        <PastilleStatut libelle={statut} classes={classesStatut(statut)} />
      </header>

      <ul className="space-y-2">
        {sous.lignes.map((l, i) => (
          <li key={`${l.articleId}-${i}`} className="flex items-center gap-3">
            <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-lg bg-surface">
              {l.image && <Image src={l.image} alt="" fill sizes="48px" className="object-cover" />}
            </div>
            <div className="min-w-0 flex-1 text-sm">
              <p className="truncate">{l.nom}</p>
              <p className="text-xs text-texte-secondaire">
                {l.variation ? `${l.variation} · ` : ""}× {l.quantite}
              </p>
            </div>
            <span className="text-sm font-medium tabular-nums">{formatFcfa(l.prixUnitaire * l.quantite)}</span>
          </li>
        ))}
      </ul>

      {!sous.livrable && <CarteRetrait sous={sous} />}

      {sous.livrable && sous.livraison && (
        <div className="mt-3 space-y-2 rounded-lg bg-surface p-3 text-sm">
          <p className="flex items-center justify-between gap-2">
            <span className="text-texte-secondaire">Livraison</span>
            <PastilleStatut libelle={sous.livraison.statut} classes={classesStatut(sous.livraison.statut)} />
          </p>
          {(sous.livraison.adresse || sous.livraison.ville) && (
            <p className="text-texte-secondaire">{[sous.livraison.adresse, sous.livraison.ville].filter(Boolean).join(", ")}</p>
          )}
          {code && (
            <div className="rounded-lg bg-primaire p-3 text-white">
              <p className="text-xs text-white/80">Code à donner au livreur à la remise du colis</p>
              <p className="font-mono text-3xl font-bold tracking-[0.3em]">{code}</p>
            </div>
          )}
        </div>
      )}

      {(!termine || sous.statut === "Livrée") && (
        <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1">
          <Link
            href={`/reclamations/nouvelle?commande=${sous.id}&numero=${encodeURIComponent(sous.numero)}`}
            className="text-sm font-semibold text-primaire hover:underline"
          >
            Signaler un problème
          </Link>
          {STATUTS_REMBOURSABLES.includes(sous.statut) && (
            <Link
              href={`/remboursements/nouveau?commande=${sous.id}&numero=${encodeURIComponent(sous.numero)}`}
              className="text-sm font-semibold text-primaire hover:underline"
            >
              Demander un remboursement
            </Link>
          )}
        </div>
      )}
    </article>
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
    return <p className="mt-3 rounded-lg bg-succes/10 p-3 text-sm text-succes">Commande retirée en boutique.</p>;
  }

  return (
    <div className="mt-3 space-y-2 rounded-lg bg-primaire/5 p-3 text-sm ring-1 ring-primaire/20">
      {sous.codeRetrait ? (
        <div>
          <p className="text-xs text-texte-secondaire">Code de retrait à présenter à la boutique</p>
          <p className="font-mono text-3xl font-bold tracking-[0.3em] text-primaire">{sous.codeRetrait}</p>
        </div>
      ) : (
        <p className="text-texte-secondaire">
          Vous recevrez votre code de retrait dès que la boutique aura préparé votre commande.
        </p>
      )}
      {echeance && (
        <p className={depasse ? "font-semibold text-erreur" : "font-medium text-primaire"}>
          {depasse ? "Délai de retrait dépassé depuis le " : "À retirer au plus tard le "}
          {dernierJourRetrait(echeance)}
        </p>
      )}
      {b?.adresse && <p className="text-texte">{b.adresse}</p>}
      {b?.ouverture && b.fermeture && (
        <p className="text-texte-secondaire">
          Ouvert de {b.ouverture} à {b.fermeture}
        </p>
      )}
      {telephone && (
        <a href={`tel:${telephone}`} className="inline-block font-semibold text-primaire underline">
          Appeler la boutique ({b?.telephone})
        </a>
      )}
    </div>
  );
}
