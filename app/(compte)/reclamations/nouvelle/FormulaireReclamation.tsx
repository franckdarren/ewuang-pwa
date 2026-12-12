"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Bouton } from "@/components/ui/Bouton";
import { Champ } from "@/components/ui/Champ";
import { OverlayChargement } from "@/components/ui/OverlayChargement";
import { apiEnvoyer } from "@/lib/apiFetch";
import { useAuthStore } from "@/stores/authStore";

/** `reclamations.description` est un VARCHAR(255) en base. */
const MAX_DESCRIPTION = 255;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function FormulaireReclamation({ commandeId, numero }: { commandeId: string; numero: string }) {
  const router = useRouter();
  const profil = useAuthStore((s) => s.profil);
  const [description, setDescription] = useState("");
  const [telephone, setTelephone] = useState(profil?.phone ?? "");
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
      "/reclamations/create",
      "POST",
      { commande_id: commandeId, description: description.trim(), phone: telephone.trim() },
      "La réclamation n'a pas pu être envoyée.",
    );
    setEnCours(false);
    if (!r.ok) return setErreur(r.message);
    router.replace("/reclamations");
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="mx-auto w-full max-w-3xl flex-1 space-y-4 px-4 py-4">
      {enCours && <OverlayChargement message="Envoi de la réclamation…" />}
      {numero && <p className="text-sm text-texte-secondaire">Commande {numero}</p>}

      <div>
        <label htmlFor="description" className="mb-1.5 block text-sm font-medium">
          Que s&apos;est-il passé ?
        </label>
        <textarea
          id="description"
          required
          rows={5}
          maxLength={MAX_DESCRIPTION}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Article abîmé, non conforme, manquant…"
          className="w-full rounded-xl border border-bordure bg-white p-3 text-base focus:outline-none focus:ring-2 focus:ring-primaire/40"
          aria-describedby="description-compteur"
        />
        <p id="description-compteur" className="mt-1 text-right text-xs text-texte-secondaire">
          {description.length} / {MAX_DESCRIPTION}
        </p>
      </div>

      <Champ
        libelle="Téléphone pour vous recontacter"
        type="tel"
        inputMode="tel"
        autoComplete="tel"
        required
        value={telephone}
        onChange={(e) => setTelephone(e.target.value)}
      />

      <p className="text-xs text-texte-secondaire">
        La boutique est informée et peut donner sa version ; l&apos;équipe Ewuang arbitre et vous répond. Pour un
        remboursement, faites une demande de remboursement depuis la commande.
      </p>

      {erreur && (
        <p role="alert" className="rounded-xl bg-erreur/10 px-4 py-3 text-sm text-erreur">
          {erreur}
        </p>
      )}
      <Bouton type="submit" disabled={enCours || !description.trim() || !telephone.trim()}>
        Envoyer la réclamation
      </Bouton>
    </form>
  );
}
