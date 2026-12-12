"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Bouton } from "@/components/ui/Bouton";
import { Champ, ChampMotDePasse } from "@/components/ui/Champ";
import { OverlayChargement } from "@/components/ui/OverlayChargement";
import { sInscrire } from "@/lib/auth/client";
import { LIENS_LEGAUX, MOT_DE_PASSE_MIN } from "@/lib/config";
import { useAuthStore, type RolePwa } from "@/stores/authStore";

/** Mêmes règles que `passwordPolicy.ts` ; le serveur reste juge. */
function verifierMotDePasse(mdp: string): string | null {
  if (mdp.length < MOT_DE_PASSE_MIN) return `Au moins ${MOT_DE_PASSE_MIN} caractères.`;
  if (!/[A-Z]/.test(mdp)) return "Au moins une lettre majuscule.";
  if (!/[0-9]/.test(mdp)) return "Au moins un chiffre.";
  return null;
}

export function FormulaireInscription() {
  const router = useRouter();
  const ouvrir = useAuthStore((s) => s.ouvrir);
  const [role, setRole] = useState<RolePwa>("Client");
  const [nom, setNom] = useState("");
  const [responsable, setResponsable] = useState("");
  const [email, setEmail] = useState("");
  const [telephone, setTelephone] = useState("");
  const [motDePasse, setMotDePasse] = useState("");
  const [cgu, setCgu] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);
  const [erreurMdp, setErreurMdp] = useState<string | null>(null);
  const [enCours, setEnCours] = useState(false);
  const [emailAConfirmer, setEmailAConfirmer] = useState(false);

  const estBoutique = role === "Boutique";

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErreur(null);
    const problemeMdp = verifierMotDePasse(motDePasse);
    setErreurMdp(problemeMdp);
    if (problemeMdp) return;

    setEnCours(true);
    try {
      const resultat = await sInscrire({
        role,
        nom,
        nomResponsable: estBoutique ? responsable : undefined,
        email,
        telephone,
        motDePasse,
      });
      if (!resultat.ok) {
        setErreur(resultat.message);
        return;
      }
      if (!resultat.connexion) {
        setEmailAConfirmer(true);
        return;
      }
      const echec = await ouvrir(resultat.connexion.refreshToken, resultat.connexion.profil);
      if (echec) {
        setErreur(echec);
        return;
      }
      router.replace("/");
    } finally {
      setEnCours(false);
    }
  }

  if (emailAConfirmer) {
    return (
      <div role="status" className="mt-6 space-y-4">
        <p className="rounded-xl bg-succes/10 px-4 py-3 text-sm text-succes">
          Compte créé. Un e-mail de confirmation vient d&apos;être envoyé à <strong>{email}</strong> : ouvrez le
          lien qu&apos;il contient, puis connectez-vous.
        </p>
        <Link href="/login" className="block text-center font-semibold text-primaire hover:underline">
          Aller à la connexion
        </Link>
      </div>
    );
  }

  const nomRequisOk = nom.trim().length >= 3 && (!estBoutique || responsable.trim().length >= 2);

  return (
    <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
      {enCours && <OverlayChargement message="Création du compte…" />}

      <fieldset>
        <legend className="mb-1.5 text-sm font-medium text-texte">Je veux</legend>
        <div className="grid grid-cols-2 gap-2 rounded-xl bg-surface p-1">
          {(["Client", "Boutique"] as const).map((r) => (
            <label
              key={r}
              className={`flex h-10 cursor-pointer items-center justify-center rounded-lg text-sm font-semibold transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-primaire ${
                role === r ? "bg-white text-primaire shadow-sm" : "text-texte-secondaire"
              }`}
            >
              <input
                type="radio"
                name="role"
                value={r}
                checked={role === r}
                onChange={() => setRole(r)}
                className="sr-only"
              />
              {r === "Client" ? "Acheter" : "Vendre"}
            </label>
          ))}
        </div>
      </fieldset>

      <Champ
        libelle={estBoutique ? "Nom de la boutique" : "Nom complet"}
        autoComplete={estBoutique ? "organization" : "name"}
        required
        minLength={3}
        value={nom}
        onChange={(e) => setNom(e.target.value)}
      />
      {estBoutique && (
        <Champ
          libelle="Nom du responsable"
          autoComplete="name"
          required
          value={responsable}
          onChange={(e) => setResponsable(e.target.value)}
        />
      )}
      <Champ
        libelle="Adresse e-mail"
        type="email"
        autoComplete="email"
        inputMode="email"
        required
        value={email}
        onChange={(e) => setEmail(e.target.value)}
      />
      <Champ
        libelle="Téléphone (facultatif)"
        type="tel"
        autoComplete="tel"
        inputMode="tel"
        placeholder="077 12 34 56"
        value={telephone}
        onChange={(e) => setTelephone(e.target.value)}
      />
      <ChampMotDePasse
        libelle="Mot de passe"
        autoComplete="new-password"
        required
        value={motDePasse}
        onChange={(e) => setMotDePasse(e.target.value)}
        erreur={erreurMdp}
        aide={`${MOT_DE_PASSE_MIN} caractères minimum, dont une majuscule et un chiffre.`}
      />

      <label className="flex items-start gap-3 text-sm text-texte">
        <input
          type="checkbox"
          checked={cgu}
          onChange={(e) => setCgu(e.target.checked)}
          className="mt-0.5 h-5 w-5 shrink-0 accent-primaire"
        />
        <span>
          J&apos;accepte les{" "}
          <a href={LIENS_LEGAUX.conditions} target="_blank" rel="noopener noreferrer" className="font-semibold text-primaire underline">
            conditions générales
          </a>{" "}
          et la{" "}
          <a href={LIENS_LEGAUX.confidentialite} target="_blank" rel="noopener noreferrer" className="font-semibold text-primaire underline">
            politique de confidentialité
          </a>
          .
        </span>
      </label>

      {erreur && (
        <p role="alert" className="rounded-xl bg-erreur/10 px-4 py-3 text-sm text-erreur">
          {erreur}
        </p>
      )}
      <Bouton type="submit" disabled={enCours || !cgu || !email || !motDePasse || !nomRequisOk}>
        Créer mon compte
      </Bouton>
      <p className="pt-2 text-center text-sm text-texte-secondaire">
        Déjà inscrit ?{" "}
        <Link href="/login" className="font-semibold text-primaire hover:underline">
          Se connecter
        </Link>
      </p>
    </form>
  );
}
