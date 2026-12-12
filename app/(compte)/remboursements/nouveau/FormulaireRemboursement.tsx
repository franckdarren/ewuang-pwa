"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Bouton } from "@/components/ui/Bouton";
import { OverlayChargement } from "@/components/ui/OverlayChargement";
import { apiEnvoyer } from "@/lib/apiFetch";

const MIN_MOTIF = 5;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function FormulaireRemboursement({ commandeId, numero }: { commandeId: string; numero: string }) {
  const router = useRouter();
  const [motif, setMotif] = useState("");
  const [erreur, setErreur] = useState<string | null>(null);
  const [enCours, setEnCours] = useState(false);

  if (!UUID.test(commandeId)) {
    return (
      <main className="flex flex-1 flex-col items-center justify-center gap-3 px-6 text-center">
        <p className="font-semibold text-primaire">Choisissez d&apos;abord la commande concernée</p>
        <Link href="/commandes" className="rounded-xl bg-primaire px-5 py-3 font-semibold text-white">
          Mes commandes
        </Link>
      </main>
    );
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErreur(null);
    setEnCours(true);
    const r = await apiEnvoyer(
      "/remboursements/create",
      "POST",
      { commande_id: commandeId, motif: motif.trim() },
      "La demande n'a pas pu être envoyée.",
    );
    setEnCours(false);
    // Les refus du serveur (non éligible, demande déjà en cours, délai de
    // carence après un rejet) arrivent avec un message clair : on l'affiche tel quel.
    if (!r.ok) return setErreur(r.message);
    router.replace("/remboursements");
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="mx-auto w-full max-w-3xl flex-1 space-y-4 px-4 py-4">
      {enCours && <OverlayChargement message="Envoi de la demande…" />}
      {numero && <p className="text-sm text-texte-secondaire">Commande {numero}</p>}
      <div>
        <label htmlFor="motif" className="mb-1.5 block text-sm font-medium">
          Pourquoi demandez-vous un remboursement ?
        </label>
        <textarea
          id="motif"
          required
          rows={5}
          maxLength={2000}
          value={motif}
          onChange={(e) => setMotif(e.target.value)}
          className="w-full rounded-xl border border-bordure bg-white p-3 text-base focus:outline-none focus:ring-2 focus:ring-primaire/40"
        />
      </div>
      <p className="text-xs text-texte-secondaire">
        La boutique a d&apos;abord la possibilité de répondre ; sans accord, l&apos;équipe Ewuang tranche. Les frais de
        livraison ne sont pas remboursés.
      </p>
      {erreur && (
        <p role="alert" className="rounded-xl bg-erreur/10 px-4 py-3 text-sm text-erreur">
          {erreur}
        </p>
      )}
      <Bouton type="submit" disabled={enCours || motif.trim().length < MIN_MOTIF}>
        Envoyer la demande
      </Bouton>
    </form>
  );
}
