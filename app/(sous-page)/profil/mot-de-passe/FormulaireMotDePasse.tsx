"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { BoutonRetourAuth } from "@/components/auth/TitreAuth";
import { ChampMotDePasse } from "@/components/ui/Champ";
import { Icone } from "@/components/ui/Icone";
import { OverlayChargement } from "@/components/ui/OverlayChargement";
import { afficherToast } from "@/components/ui/Toast";
import { apiEnvoyer } from "@/lib/apiFetch";
import { MOT_DE_PASSE_MIN } from "@/lib/config";
import { useAuthStore } from "@/stores/authStore";

/** Validateur du nouveau mot de passe, mêmes messages qu'ewg. */
function probleme(mdp: string): string | null {
  if (!mdp) return "Nouveau mot de passe requis";
  if (mdp.length < MOT_DE_PASSE_MIN) return `Au moins ${MOT_DE_PASSE_MIN} caractères requis`;
  if (!/[A-Z]/.test(mdp)) return "Au moins une lettre majuscule requise";
  if (!/[0-9]/.test(mdp)) return "Au moins un chiffre requis";
  return null;
}

/**
 * `ChangePasswordScreen` d'ewg : bouclier turquoise 72 px, « Changer le » /
 * « mot de passe » en 32/800, trois champs à œil, encart d'information et
 * bouton 56 px. Écart assumé : ewg renvoie vers la connexion après coup, mais
 * l'API garde l'appareil courant connecté et ne déconnecte que les autres —
 * on revient donc au profil, et l'encart le dit.
 */
export function FormulaireMotDePasse() {
  const router = useRouter();
  const role = useAuthStore((s) => s.profil?.role);
  const [actuel, setActuel] = useState("");
  const [nouveau, setNouveau] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [tente, setTente] = useState(false);
  const [enCours, setEnCours] = useState(false);

  const erreurs = {
    actuel: actuel ? null : "Mot de passe actuel requis",
    nouveau: probleme(nouveau),
    confirmation: !confirmation ? "Confirmation requise" : confirmation !== nouveau ? "Les mots de passe ne correspondent pas" : null,
  };
  const retour = role === "Boutique" ? "/boutique" : "/profil";

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setTente(true);
    if (erreurs.actuel || erreurs.nouveau || erreurs.confirmation) return;
    setEnCours(true);
    const r = await apiEnvoyer(
      "/auth/change-password",
      "PATCH",
      { current_password: actuel, new_password: nouveau },
      "Le mot de passe n'a pas pu être changé.",
    );
    setEnCours(false);
    if (!r.ok) return afficherToast(r.message);
    afficherToast("Mot de passe changé avec succès");
    router.replace(retour);
  }

  return (
    <main className="mx-auto w-full max-w-md flex-1 px-6" style={{ paddingTop: "calc(env(safe-area-inset-top) + 20px)", paddingBottom: "calc(env(safe-area-inset-bottom) + 32px)" }}>
      {enCours && <OverlayChargement message="Modification en cours..." />}
      <BoutonRetourAuth href={retour} />

      <div className="mt-8 flex justify-center">
        <span className="flex h-18 w-18 items-center justify-center rounded-[22px] bg-secondaire/10 text-secondaire">
          <Icone nom="shield_outlined" taille={36} />
        </span>
      </div>
      <h1 className="mt-7 text-center text-ewg-display font-extrabold leading-[1.1] tracking-[-1px]">
        <span className="block text-primaire">Changer le</span>
        <span className="block text-secondaire">mot de passe</span>
      </h1>
      <p className="mt-3 text-center text-ewg-base text-texte-secondaire">Sécurisez votre compte avec un nouveau mot de passe.</p>

      <form onSubmit={handleSubmit} noValidate className="mt-9 space-y-4.5">
        <ChampMotDePasse
          apparence="auth"
          libelle="Mot de passe actuel"
          autoComplete="current-password"
          icone="lock_outline_rounded"
          value={actuel}
          onChange={(e) => setActuel(e.target.value)}
          erreur={tente ? erreurs.actuel : null}
        />
        <ChampMotDePasse
          apparence="auth"
          libelle="Nouveau mot de passe"
          autoComplete="new-password"
          icone="lock_reset_rounded"
          value={nouveau}
          onChange={(e) => setNouveau(e.target.value)}
          erreur={tente || nouveau ? erreurs.nouveau : null}
          aide={`Au moins ${MOT_DE_PASSE_MIN} caractères, 1 majuscule, 1 chiffre`}
        />
        <ChampMotDePasse
          apparence="auth"
          libelle="Confirmer le mot de passe"
          autoComplete="new-password"
          icone="check_circle_outline_rounded"
          value={confirmation}
          onChange={(e) => setConfirmation(e.target.value)}
          erreur={tente ? erreurs.confirmation : null}
        />

        <p className="mt-6! flex items-center gap-3 rounded-[14px] bg-secondaire/6 p-3.5 text-ewg-sm leading-[1.4] text-texte-secondaire">
          <Icone nom="info_outline_rounded" taille={20} className="shrink-0 text-secondaire" />
          Vous restez connecté sur cet appareil ; vos autres appareils seront déconnectés.
        </p>

        <button
          type="submit"
          disabled={enCours}
          className="mt-8! flex h-14 w-full items-center justify-center gap-2 rounded-2xl bg-primaire texte-bouton text-white disabled:bg-primaire/60 active:scale-[0.98]"
        >
          <Icone nom="check_rounded" taille={20} />
          Modifier le mot de passe
        </button>
      </form>
    </main>
  );
}
