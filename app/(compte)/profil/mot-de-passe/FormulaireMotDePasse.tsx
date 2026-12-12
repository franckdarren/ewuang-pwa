"use client";

import { useState, type FormEvent } from "react";
import { Bouton } from "@/components/ui/Bouton";
import { ChampMotDePasse } from "@/components/ui/Champ";
import { OverlayChargement } from "@/components/ui/OverlayChargement";
import { apiEnvoyer } from "@/lib/apiFetch";
import { MOT_DE_PASSE_MIN } from "@/lib/config";

function probleme(mdp: string): string | null {
  if (mdp.length < MOT_DE_PASSE_MIN) return `Au moins ${MOT_DE_PASSE_MIN} caractères.`;
  if (!/[A-Z]/.test(mdp)) return "Au moins une lettre majuscule.";
  if (!/[0-9]/.test(mdp)) return "Au moins un chiffre.";
  return null;
}

export function FormulaireMotDePasse() {
  const [actuel, setActuel] = useState("");
  const [nouveau, setNouveau] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [erreur, setErreur] = useState<string | null>(null);
  const [succes, setSucces] = useState(false);
  const [enCours, setEnCours] = useState(false);

  const regle = nouveau ? probleme(nouveau) : null;
  const differents = confirmation.length > 0 && confirmation !== nouveau;

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (regle || differents) return;
    setErreur(null);
    setEnCours(true);
    const r = await apiEnvoyer(
      "/auth/change-password",
      "PATCH",
      { current_password: actuel, new_password: nouveau },
      "Le mot de passe n'a pas pu être changé.",
    );
    setEnCours(false);
    if (!r.ok) return setErreur(r.message);
    setSucces(true);
    setActuel("");
    setNouveau("");
    setConfirmation("");
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="mx-auto w-full max-w-md flex-1 space-y-4 px-4 py-4">
      {enCours && <OverlayChargement message="Changement du mot de passe…" />}
      {succes && (
        <p role="status" className="rounded-xl bg-succes/10 px-4 py-3 text-sm text-succes">
          Mot de passe changé.
        </p>
      )}
      <ChampMotDePasse libelle="Mot de passe actuel" autoComplete="current-password" value={actuel} onChange={(e) => setActuel(e.target.value)} />
      <ChampMotDePasse
        libelle="Nouveau mot de passe"
        autoComplete="new-password"
        value={nouveau}
        onChange={(e) => setNouveau(e.target.value)}
        erreur={regle}
        aide={`${MOT_DE_PASSE_MIN} caractères minimum, dont une majuscule et un chiffre.`}
      />
      <ChampMotDePasse
        libelle="Confirmer le nouveau mot de passe"
        autoComplete="new-password"
        value={confirmation}
        onChange={(e) => setConfirmation(e.target.value)}
        erreur={differents ? "Les deux mots de passe ne correspondent pas." : null}
      />
      {erreur && (
        <p role="alert" className="rounded-xl bg-erreur/10 px-4 py-3 text-sm text-erreur">
          {erreur}
        </p>
      )}
      <Bouton type="submit" disabled={enCours || !actuel || !nouveau || !!regle || confirmation !== nouveau}>
        Changer le mot de passe
      </Bouton>
    </form>
  );
}
