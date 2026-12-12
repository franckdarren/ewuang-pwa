"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Bouton } from "@/components/ui/Bouton";
import { Champ, ChampMotDePasse } from "@/components/ui/Champ";
import { Icone, type NomIcone } from "@/components/ui/Icone";
import { OverlayChargement } from "@/components/ui/OverlayChargement";
import { sInscrire } from "@/lib/auth/client";
import { LIENS_LEGAUX, MOT_DE_PASSE_MIN } from "@/lib/config";
import { useAuthStore, type RolePwa } from "@/stores/authStore";

/** Mêmes règles que `passwordPolicy.ts` et les messages de `signup_form.dart` ; le serveur reste juge. */
function verifierMotDePasse(mdp: string): string | null {
  if (mdp.length < MOT_DE_PASSE_MIN) return `Minimum ${MOT_DE_PASSE_MIN} caractères`;
  if (!/[A-Z]/.test(mdp)) return "Au moins une lettre majuscule requise";
  if (!/[0-9]/.test(mdp)) return "Au moins un chiffre requis";
  return null;
}

/** `SignupForm` d'ewg, mêmes champs, même ordre, mêmes libellés. */
export function FormulaireInscription() {
  const router = useRouter();
  const ouvrir = useAuthStore((s) => s.ouvrir);
  const [role, setRole] = useState<RolePwa>("Client");
  const [nom, setNom] = useState("");
  const [responsable, setResponsable] = useState("");
  const [email, setEmail] = useState("");
  const [telephone, setTelephone] = useState("");
  const [motDePasse, setMotDePasse] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [cgu, setCgu] = useState(false);
  const [erreurCgu, setErreurCgu] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);
  const [erreurMdp, setErreurMdp] = useState<string | null>(null);
  const [enCours, setEnCours] = useState(false);
  const [emailAConfirmer, setEmailAConfirmer] = useState(false);

  const estBoutique = role === "Boutique";
  const confirmationFausse = confirmation.length > 0 && confirmation !== motDePasse;

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErreur(null);
    const problemeMdp = verifierMotDePasse(motDePasse);
    setErreurMdp(problemeMdp);
    if (problemeMdp || confirmation !== motDePasse) return;
    // La case CGU n'est pas un champ comme les autres : validée à la main, comme ewg.
    if (!cgu) {
      setErreurCgu(true);
      return;
    }

    setEnCours(true);
    try {
      const resultat = await sInscrire({ role, nom, nomResponsable: estBoutique ? responsable : undefined, email, telephone, motDePasse });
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
      router.replace(estBoutique ? "/boutique" : "/");
    } finally {
      setEnCours(false);
    }
  }

  if (emailAConfirmer) {
    return (
      <div role="status" className="fondu-phase space-y-5">
        <p className="flex items-start gap-2 rounded-xl bg-succes px-4 py-3 text-ewg-base font-medium text-white">
          <Icone nom="check_circle_rounded" taille={20} className="shrink-0" />
          <span>
            Compte créé avec succès ! Un e-mail de confirmation vient d&apos;être envoyé à <strong>{email}</strong> : ouvrez le
            lien qu&apos;il contient, puis connectez-vous.
          </span>
        </p>
        <Link href="/login" className="flex h-14 items-center justify-center gap-2 rounded-2xl bg-primaire texte-bouton text-white">
          Se connecter
          <Icone nom="arrow_forward_rounded" taille={20} />
        </Link>
      </div>
    );
  }

  const champsOk =
    nom.trim().length >= 3 && (!estBoutique || responsable.trim().length >= 2) && telephone.trim() && email && motDePasse && confirmation;

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4.5">
      {enCours && <OverlayChargement message="Création du compte..." />}

      {estBoutique && (
        <Champ
          apparence="auth"
          libelle="Nom du propriétaire / gérant"
          placeholder="Anne Mboumba"
          icone="person_outline_rounded"
          autoComplete="name"
          value={responsable}
          onChange={(e) => setResponsable(e.target.value)}
        />
      )}
      <Champ
        apparence="auth"
        libelle={estBoutique ? "Nom de la boutique" : "Nom complet"}
        placeholder={estBoutique ? "Ma Boutique" : "Jean Dupont"}
        icone={estBoutique ? "storefront_outlined" : "person_outline_rounded"}
        autoComplete={estBoutique ? "organization" : "name"}
        value={nom}
        onChange={(e) => setNom(e.target.value)}
      />
      <Champ
        apparence="auth"
        libelle="Téléphone"
        placeholder="+241 XX XX XX XX"
        icone="phone_outlined"
        type="tel"
        inputMode="tel"
        autoComplete="tel"
        value={telephone}
        onChange={(e) => setTelephone(e.target.value)}
      />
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
      <ChampMotDePasse
        apparence="auth"
        libelle="Mot de passe"
        placeholder="8 caractères, 1 majuscule, 1 chiffre"
        autoComplete="new-password"
        value={motDePasse}
        onChange={(e) => setMotDePasse(e.target.value)}
        erreur={erreurMdp}
      />
      <ChampMotDePasse
        apparence="auth"
        libelle="Confirmer le mot de passe"
        placeholder="Saisissez à nouveau le mot de passe"
        autoComplete="new-password"
        value={confirmation}
        onChange={(e) => setConfirmation(e.target.value)}
        erreur={confirmationFausse ? "Les mots de passe ne correspondent pas" : null}
      />

      <fieldset className="pt-2">
        <legend className="mb-2.5 text-ewg-base font-semibold text-primaire/80">Type de compte</legend>
        <div className="grid grid-cols-2 gap-3">
          <CarteRole libelle="Client" icone="person_outline_rounded" actif={!estBoutique} onChoisir={() => setRole("Client")} />
          <CarteRole libelle="Boutique" icone="storefront_outlined" actif={estBoutique} onChoisir={() => setRole("Boutique")} />
        </div>
      </fieldset>

      <label className="flex items-start gap-3 pt-2">
        <input
          type="checkbox"
          checked={cgu}
          onChange={(e) => {
            setCgu(e.target.checked);
            setErreurCgu(false);
          }}
          className={`mt-0.5 h-6 w-6 shrink-0 appearance-none rounded-md border-[1.5px] bg-white bg-center bg-no-repeat transition-colors checked:border-secondaire checked:bg-secondaire checked:bg-[url('data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%2024%2024%22%20fill%3D%22white%22%3E%3Cpath%20d%3D%22M9%2016.2L4.8%2012l-1.4%201.4L9%2019%2021%207l-1.4-1.4L9%2016.2z%22%2F%3E%3C%2Fsvg%3E')] ${
            erreurCgu ? "border-erreur" : "border-gray-400"
          }`}
        />
        <span className="text-ewg-md leading-[1.45] text-texte-secondaire">
          J&apos;ai lu et j&apos;accepte les{" "}
          <a href={LIENS_LEGAUX.conditions} target="_blank" rel="noopener noreferrer" className="font-bold text-secondaire-fonce">
            Conditions Générales d&apos;Utilisation
          </a>{" "}
          et la{" "}
          <a href={LIENS_LEGAUX.confidentialite} target="_blank" rel="noopener noreferrer" className="font-bold text-secondaire-fonce">
            Politique de confidentialité
          </a>
          .
        </span>
      </label>
      {erreurCgu && <p className="-mt-2 text-ewg-sm text-erreur">Vous devez accepter les conditions pour créer un compte.</p>}

      {erreur && (
        <p role="alert" className="fondu-phase flex items-start gap-2 rounded-xl bg-erreur px-4 py-3 text-ewg-base font-medium text-white">
          <Icone nom="error_outline_rounded" taille={20} className="shrink-0" />
          {erreur}
        </p>
      )}
      <Bouton type="submit" className="mt-2" disabled={enCours || !champsOk || !cgu} iconeApres="arrow_forward_rounded">
        Créer mon compte
      </Bouton>
      <div className="pt-2">
        <div className="flex items-center gap-4" role="separator">
          <span className="h-px flex-1 bg-gray-200" />
          <span className="text-ewg-md font-medium text-texte-tertiaire">ou</span>
          <span className="h-px flex-1 bg-gray-200" />
        </div>
      </div>
      <p className="text-center text-ewg-base text-texte-secondaire">
        Déjà un compte ?{" "}
        <Link href="/login" className="font-bold text-primaire">
          Connectez-vous
        </Link>
      </p>
    </form>
  );
}

/** `_RoleChip` : aplat primaire et ombre quand choisi, sinon fond #F9FAFB bordé gris, 250 ms. */
function CarteRole({ libelle, icone, actif, onChoisir }: { libelle: string; icone: NomIcone; actif: boolean; onChoisir: () => void }) {
  return (
    <label
      className={`flex cursor-pointer items-center justify-center gap-2 rounded-[14px] py-4 text-ewg-base font-semibold transition-all duration-250 has-focus-visible:outline-2 has-focus-visible:outline-secondaire ${
        actif
          ? "border-[1.5px] border-primaire bg-primaire text-white shadow-[0_4px_12px_rgb(24_51_86/0.2)]"
          : "border border-gray-200 bg-[#f9fafb] text-texte-secondaire"
      }`}
    >
      <input type="radio" name="role" checked={actif} onChange={onChoisir} className="sr-only" />
      <Icone nom={icone} taille={20} />
      {libelle}
    </label>
  );
}
