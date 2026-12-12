"use client";

import Link from "next/link";
import { ListeChargement, ListeErreur, ListeVide, PastilleStatut } from "@/components/ui/EtatsListe";
import { lireReclamations } from "@/lib/apresVente/types";
import { formatJour } from "@/lib/dates";
import { classesStatut } from "@/lib/statuts";
import { useApi } from "@/lib/useApi";

export function ListeReclamations() {
  const r = useApi("/reclamations/user?limit=50", lireReclamations);

  return (
    <main className="mx-auto w-full max-w-3xl flex-1 space-y-3 px-4 py-4">
      <p className="text-sm text-texte-secondaire">
        Un problème avec une commande ? Ouvrez-la dans{" "}
        <Link href="/commandes" className="font-semibold text-primaire underline">
          Mes commandes
        </Link>{" "}
        puis touchez « Signaler un problème ».
      </p>
      {r.etat === "chargement" && <ListeChargement />}
      {r.etat === "erreur" && <ListeErreur message={r.message} onReessayer={r.recharger} />}
      {r.etat === "ok" && r.donnees.length === 0 && <ListeVide titre="Aucune réclamation" />}
      {r.etat === "ok" &&
        r.donnees.map((rec) => (
          <article key={rec.id} className="space-y-2 rounded-2xl bg-white p-4 ring-1 ring-bordure">
            <header className="flex items-start justify-between gap-2">
              <div>
                <p className="font-semibold">Commande {rec.numeroCommande}</p>
                <p className="text-xs text-texte-secondaire">{formatJour(rec.creeLe)}</p>
              </div>
              <PastilleStatut libelle={rec.statut} classes={classesStatut(rec.statut)} />
            </header>
            <p className="whitespace-pre-line text-sm">{rec.description}</p>
            {rec.reponseVendeur && (
              <div className="rounded-lg bg-surface p-3 text-sm">
                <p className="mb-1 text-xs font-semibold text-texte-secondaire">Réponse de la boutique</p>
                <p className="whitespace-pre-line">{rec.reponseVendeur}</p>
              </div>
            )}
            {rec.reponse && (
              <div className="rounded-lg bg-primaire/5 p-3 text-sm ring-1 ring-primaire/20">
                <p className="mb-1 text-xs font-semibold text-primaire">Réponse d&apos;Ewuang</p>
                <p className="whitespace-pre-line">{rec.reponse}</p>
              </div>
            )}
            <Link href={`/messages?reclamation=${rec.id}`} className="inline-block text-sm font-semibold text-primaire hover:underline">
              Écrire au service client
            </Link>
          </article>
        ))}
    </main>
  );
}
