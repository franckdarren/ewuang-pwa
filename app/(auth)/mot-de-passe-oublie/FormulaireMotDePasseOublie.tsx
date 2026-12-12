"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { TitreAuth } from "@/components/auth/TitreAuth";
import { Bouton } from "@/components/ui/Bouton";
import { Champ } from "@/components/ui/Champ";
import { Icone } from "@/components/ui/Icone";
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

  return (
    <>
      <TitreAuth
        ligne1="Mot de passe"
        ligne2="oublié ?"
        accroche={envoye ? "Vérifiez votre boîte mail pour continuer." : "Pas de souci, nous vous enverrons un lien de réinitialisation."}
      />
      {envoye ? (
        // Même réponse que le compte existe ou non (le serveur ne le révèle pas).
        <div role="status" className="fondu-phase mt-8 space-y-5">
          <p className="flex items-start gap-2 rounded-2xl bg-secondaire/10 p-4 text-ewg-base text-primaire">
            <Icone nom="mail_outline_rounded" taille={22} className="shrink-0 text-secondaire-fonce" />
            <span>
              Si un compte existe pour <strong>{email}</strong>, un lien de réinitialisation vient d&apos;être envoyé. Ouvrez-le
              une seule fois : il n&apos;est valable qu&apos;une fois.
            </span>
          </p>
          <Link href="/login" className="flex h-14 items-center justify-center rounded-2xl bg-primaire texte-bouton text-white">
            Retour à la connexion
          </Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit} noValidate className="mt-8 space-y-5">
          {enCours && <OverlayChargement message="Envoi en cours..." />}
          <p className="flex items-center gap-2 rounded-xl bg-secondaire/10 px-3.5 py-3 text-ewg-md text-texte-secondaire">
            <Icone nom="error_outline_rounded" taille={18} className="shrink-0 text-secondaire" />
            Entrez l&apos;email associé à votre compte.
          </p>
          <Champ
            apparence="auth"
            libelle="Adresse email"
            placeholder="votre@email.com"
            icone="alternate_email_rounded"
            type="email"
            inputMode="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          {erreur && (
            <p role="alert" className="fondu-phase flex items-start gap-2 rounded-xl bg-erreur px-4 py-3 text-ewg-base font-medium text-white">
              <Icone nom="error_outline_rounded" taille={20} className="shrink-0" />
              {erreur}
            </p>
          )}
          <Bouton type="submit" disabled={enCours || !email} iconeApres="arrow_forward_rounded">
            Envoyer le lien
          </Bouton>
        </form>
      )}
    </>
  );
}
