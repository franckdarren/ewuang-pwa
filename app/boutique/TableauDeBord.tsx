"use client";

import Link from "next/link";
import { ActivationNotifications } from "@/components/push/ActivationNotifications";
import { lireNombre, lireObjet } from "@/lib/catalogue/types";
import {
  lireReclamationsBoutique,
  lireRemboursementsVendeur,
  lireTotal,
  reclamationClose,
} from "@/lib/boutique/types";
import { useApi, type EtatApi } from "@/lib/useApi";
import { useAuthStore } from "@/stores/authStore";

const lireStockFaible = (v: unknown) => lireNombre(lireObjet(lireObjet(v).summary).total);
const lireRembAttente = (v: unknown) =>
  lireRemboursementsVendeur(v).filter((r) => r.statut === "En attente réponse vendeur").length;
const lireReclSansReponse = (v: unknown) =>
  lireReclamationsBoutique(v).filter((r) => !r.reponseVendeur && !reclamationClose(r.statut)).length;

/** Ce qui attend une action de la boutique, chaque tuile menant à l'écran où agir. */
export function TableauDeBord() {
  const nom = useAuthStore((s) => s.profil?.name);
  const aPreparer = useApi(`/commandes/boutique?statut=${encodeURIComponent("En préparation")}&limit=1`, lireTotal);
  const pretes = useApi(`/commandes/boutique?statut=${encodeURIComponent("Prête pour livraison")}&limit=1`, lireTotal);
  const stock = useApi("/stocks/low-stock?threshold=5", lireStockFaible);
  const remb = useApi("/remboursements/vendeur", lireRembAttente);
  const recl = useApi("/reclamations/boutique/list", lireReclSansReponse);

  return (
    <div className="space-y-5">
      <header>
        <p className="text-sm text-texte-secondaire">Bonjour</p>
        <h1 className="text-2xl font-bold text-primaire">{nom ?? "Ma boutique"}</h1>
      </header>

      <div className="grid grid-cols-2 gap-3">
        <Tuile etat={aPreparer} libelle="À préparer" href="/boutique/commandes?statut=preparation" accent />
        <Tuile etat={pretes} libelle="Prêtes" href="/boutique/commandes?statut=pretes" />
        <Tuile etat={stock} libelle="Stock faible ou épuisé" href="/boutique/stocks" alerte />
        <Tuile etat={remb} libelle="Remboursements à traiter" href="/boutique/remboursements" alerte />
        <Tuile etat={recl} libelle="Réclamations sans réponse" href="/boutique/reclamations" alerte />
      </div>

      <ActivationNotifications />
    </div>
  );
}

type PropsTuile = { etat: EtatApi<number>; libelle: string; href: string; accent?: boolean; alerte?: boolean };

function Tuile({ etat, libelle, href, accent = false, alerte = false }: PropsTuile) {
  const n = etat.etat === "ok" ? etat.donnees : null;
  const urgent = alerte && n !== null && n > 0;
  const fond = accent ? "bg-primaire text-white" : urgent ? "bg-white ring-2 ring-erreur/40" : "bg-white ring-1 ring-bordure";
  return (
    <Link href={href} className={`flex min-h-24 flex-col justify-between rounded-2xl p-4 transition-transform active:scale-[0.98] ${fond}`}>
      <span className={`text-3xl font-bold tabular-nums ${accent ? "" : urgent ? "text-erreur" : "text-primaire"}`}>
        {etat.etat === "chargement" ? "…" : etat.etat === "erreur" ? "—" : n}
      </span>
      <span className={`text-sm font-medium ${accent ? "text-white/90" : "text-texte"}`}>{libelle}</span>
    </Link>
  );
}
