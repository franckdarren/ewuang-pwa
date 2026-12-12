"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Bouton } from "@/components/ui/Bouton";
import { Champ, ChampMotDePasse } from "@/components/ui/Champ";
import { Icone } from "@/components/ui/Icone";
import { OverlayChargement } from "@/components/ui/OverlayChargement";
import { seConnecter } from "@/lib/auth/client";
import { useAuthStore } from "@/stores/authStore";

/**
 * `?suite=/commande` : où revenir après connexion. Uniquement un chemin interne
 * (« / » suivi d'autre chose que « / » ou « \ ») — jamais une URL externe,
 * sinon le lien de connexion servirait de redirection ouverte.
 */
function destinationApresConnexion(role: string): string {
  const suite = new URLSearchParams(window.location.search).get("suite");
  if (suite && /^\/(?![/\\])/.test(suite)) return suite;
  // Sans retour demandé, une boutique arrive dans son espace, comme dans ewg.
  return role === "Boutique" ? "/boutique" : "/";
}

export function FormulaireConnexion() {
  const router = useRouter();
  const ouvrir = useAuthStore((s) => s.ouvrir);
  const [email, setEmail] = useState("");
  const [motDePasse, setMotDePasse] = useState("");
  const [erreur, setErreur] = useState<string | null>(null);
  const [enCours, setEnCours] = useState(false);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErreur(null);
    setEnCours(true);
    try {
      const resultat = await seConnecter(email, motDePasse);
      if (!resultat.ok) {
        setErreur(resultat.message);
        return;
      }
      const echec = await ouvrir(resultat.refreshToken, resultat.profil);
      if (echec) {
        setErreur(echec);
        return;
      }
      router.replace(destinationApresConnexion(resultat.profil.role));
    } finally {
      setEnCours(false);
    }
  }

  return (
    // `LoginForm` d'ewg : e-mail, mot de passe, lien « Mot de passe oublié ? »,
    // bouton 56 px avec flèche, puis « Pas encore de compte ? Inscrivez-vous ».
    <form onSubmit={handleSubmit} noValidate>
      {enCours && <OverlayChargement message="Connexion en cours..." />}
      <Champ
        apparence="auth"
        libelle="Adresse email"
        placeholder="votre@email.com"
        icone="alternate_email_rounded"
        type="email"
        autoComplete="email"
        inputMode="email"
        required
        value={email}
        onChange={(e) => setEmail(e.target.value)}
      />
      <ChampMotDePasse
        apparence="auth"
        className="mt-4.5"
        libelle="Mot de passe"
        placeholder="Votre mot de passe"
        autoComplete="current-password"
        required
        value={motDePasse}
        onChange={(e) => setMotDePasse(e.target.value)}
      />
      <div className="mt-2 text-right">
        <Link href="/mot-de-passe-oublie" className="inline-block py-1 text-ewg-md font-semibold text-secondaire">
          Mot de passe oublié ?
        </Link>
      </div>
      {erreur && (
        <p role="alert" className="fondu-phase mt-3 flex items-start gap-2 rounded-xl bg-erreur px-4 py-3 text-ewg-base font-medium text-white">
          <Icone nom="error_outline_rounded" taille={20} className="shrink-0" />
          {erreur}
        </p>
      )}
      <Bouton type="submit" className="mt-7" disabled={enCours || !email || !motDePasse} iconeApres="arrow_forward_rounded">
        Se connecter
      </Bouton>
      <p className="mt-6 text-center text-ewg-base text-texte-secondaire">
        Pas encore de compte ?{" "}
        <Link href="/inscription" className="font-bold text-primaire">
          Inscrivez-vous
        </Link>
      </p>
    </form>
  );
}
