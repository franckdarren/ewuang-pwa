"use client";

import { useState } from "react";
import { ListeChargement, ListeErreur, ListeVide } from "@/components/ui/EtatsListe";
import { lirePageCommandesBoutique } from "@/lib/boutique/types";
import { useApi } from "@/lib/useApi";
import { CarteCommandeBoutique } from "./CarteCommandeBoutique";

/** Étapes vues par la boutique — libellés de l'enum `commandes_statut`. */
export const FILTRES = {
  preparation: { libelle: "À préparer", statut: "En préparation" },
  pretes: { libelle: "Prêtes", statut: "Prête pour livraison" },
  livraison: { libelle: "En livraison", statut: "En cours de livraison" },
  livrees: { libelle: "Livrées", statut: "Livrée" },
  toutes: { libelle: "Toutes", statut: null },
} as const;
export type CleFiltre = keyof typeof FILTRES;

export function CommandesRecues({ filtreInitial }: { filtreInitial: CleFiltre }) {
  const [filtre, setFiltre] = useState<CleFiltre>(filtreInitial);
  const [page, setPage] = useState(1);
  const statut = FILTRES[filtre].statut;
  const r = useApi(
    `/commandes/boutique?page=${page}&limit=20${statut ? `&statut=${encodeURIComponent(statut)}` : ""}`,
    lirePageCommandesBoutique,
  );

  function choisir(f: CleFiltre) {
    setFiltre(f);
    setPage(1);
    // L'URL suit le filtre : un retour arrière ou un partage retombe au même endroit.
    window.history.replaceState(null, "", `/boutique/commandes?statut=${f}`);
  }

  return (
    <div className="space-y-3">
      <h1 className="text-xl font-bold text-primaire">Commandes reçues</h1>
      <div role="tablist" aria-label="Étape" className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 scrollbar-none">
        {(Object.keys(FILTRES) as CleFiltre[]).map((f) => (
          <button
            key={f}
            type="button"
            role="tab"
            aria-selected={f === filtre}
            onClick={() => choisir(f)}
            className={`shrink-0 rounded-full px-4 py-2 text-sm font-semibold ring-1 ${
              f === filtre ? "bg-primaire text-white ring-primaire" : "bg-white text-primaire ring-bordure"
            }`}
          >
            {FILTRES[f].libelle}
          </button>
        ))}
      </div>

      {r.etat === "chargement" && <ListeChargement />}
      {r.etat === "erreur" && <ListeErreur message={r.message} onReessayer={r.recharger} />}
      {r.etat === "ok" && r.donnees.commandes.length === 0 && <ListeVide titre="Aucune commande à cette étape" />}
      {r.etat === "ok" &&
        r.donnees.commandes.map((c) => <CarteCommandeBoutique key={c.id} commande={c} onChange={r.recharger} />)}

      {r.etat === "ok" && r.donnees.totalPages > 1 && (
        <nav aria-label="Pagination" className="flex items-center justify-between pt-2">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => setPage((p) => p - 1)}
            className="rounded-xl bg-white px-4 py-2.5 font-semibold text-primaire ring-1 ring-bordure disabled:opacity-40"
          >
            ← Récentes
          </button>
          <span className="text-sm text-texte-secondaire">
            {page} / {r.donnees.totalPages}
          </span>
          <button
            type="button"
            disabled={page >= r.donnees.totalPages}
            onClick={() => setPage((p) => p + 1)}
            className="rounded-xl bg-white px-4 py-2.5 font-semibold text-primaire ring-1 ring-bordure disabled:opacity-40"
          >
            Plus anciennes →
          </button>
        </nav>
      )}
    </div>
  );
}
