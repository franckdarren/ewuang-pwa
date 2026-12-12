"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Bouton } from "@/components/ui/Bouton";
import { Champ, ChampMotDePasse } from "@/components/ui/Champ";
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
    <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
      {enCours && <OverlayChargement message="Connexion…" />}
      <Champ
        libelle="Adresse e-mail"
        type="email"
        autoComplete="email"
        inputMode="email"
        required
        value={email}
        onChange={(e) => setEmail(e.target.value)}
      />
      <ChampMotDePasse
        libelle="Mot de passe"
        autoComplete="current-password"
        required
        value={motDePasse}
        onChange={(e) => setMotDePasse(e.target.value)}
      />
      <div className="text-right">
        <Link href="/mot-de-passe-oublie" className="text-sm font-medium text-primaire hover:underline">
          Mot de passe oublié ?
        </Link>
      </div>
      {erreur && (
        <p role="alert" className="rounded-xl bg-erreur/10 px-4 py-3 text-sm text-erreur">
          {erreur}
        </p>
      )}
      <Bouton type="submit" disabled={enCours || !email || !motDePasse}>
        Se connecter
      </Bouton>
      <p className="pt-2 text-center text-sm text-texte-secondaire">
        Pas encore de compte ?{" "}
        <Link href="/inscription" className="font-semibold text-primaire hover:underline">
          Créer un compte
        </Link>
      </p>
    </form>
  );
}
