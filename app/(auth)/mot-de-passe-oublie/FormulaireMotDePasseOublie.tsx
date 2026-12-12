"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { Bouton } from "@/components/ui/Bouton";
import { Champ } from "@/components/ui/Champ";
import { OverlayChargement } from "@/components/ui/OverlayChargement";
import { demanderReinitialisation } from "@/lib/auth/client";

export function FormulaireMotDePasseOublie() {
  const [email, setEmail] = useState("");
  const [erreur, setErreur] = useState<string | null>(null);
  const [enCours, setEnCours] = useState(false);
  const [envoye, setEnvoye] = useState(false);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErreur(null);
    setEnCours(true);
    try {
      const probleme = await demanderReinitialisation(email);
      if (probleme) setErreur(probleme);
      else setEnvoye(true);
    } finally {
      setEnCours(false);
    }
  }

  if (envoye) {
    // Même réponse que le compte existe ou non (le serveur ne le révèle pas).
    return (
      <div role="status" className="mt-6 space-y-4">
        <p className="rounded-xl bg-succes/10 px-4 py-3 text-sm text-succes">
          Si un compte existe pour <strong>{email}</strong>, un lien de réinitialisation vient d&apos;être envoyé.
          Ouvrez-le une seule fois : il n&apos;est valable qu&apos;une fois.
        </p>
        <Link href="/login" className="block text-center font-semibold text-primaire hover:underline">
          Retour à la connexion
        </Link>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
      {enCours && <OverlayChargement message="Envoi du lien…" />}
      <Champ
        libelle="Adresse e-mail"
        type="email"
        autoComplete="email"
        inputMode="email"
        required
        value={email}
        onChange={(e) => setEmail(e.target.value)}
      />
      {erreur && (
        <p role="alert" className="rounded-xl bg-erreur/10 px-4 py-3 text-sm text-erreur">
          {erreur}
        </p>
      )}
      <Bouton type="submit" disabled={enCours || !email}>
        Envoyer le lien
      </Bouton>
      <Link href="/login" className="block text-center text-sm font-medium text-primaire hover:underline">
        Retour à la connexion
      </Link>
    </form>
  );
}
