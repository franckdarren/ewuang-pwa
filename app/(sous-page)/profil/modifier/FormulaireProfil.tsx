"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Bouton } from "@/components/ui/Bouton";
import { Champ } from "@/components/ui/Champ";
import { OverlayChargement } from "@/components/ui/OverlayChargement";
import { apiEnvoyer } from "@/lib/apiFetch";
import { useAuthStore } from "@/stores/authStore";

/**
 * Nom et téléphone (`PATCH /users/update`). L'e-mail est l'identifiant de
 * connexion : il ne se change pas ici. Les champs de boutique (adresse,
 * horaires, logo) viendront avec l'espace boutique.
 */
export function FormulaireProfil() {
  const router = useRouter();
  const profil = useAuthStore((s) => s.profil);
  const restaurer = useAuthStore((s) => s.restaurer);
  const [nom, setNom] = useState(profil?.name ?? "");
  const [telephone, setTelephone] = useState(profil?.phone ?? "");
  const [erreur, setErreur] = useState<string | null>(null);
  const [enCours, setEnCours] = useState(false);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErreur(null);
    setEnCours(true);
    const r = await apiEnvoyer("/users/update", "PATCH", { name: nom.trim(), phone: telephone.trim() }, "Le profil n'a pas pu être enregistré.");
    if (!r.ok) {
      setEnCours(false);
      return setErreur(r.message);
    }
    await restaurer(); // relit le profil à jour
    router.replace("/profil");
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="mx-auto w-full max-w-md flex-1 space-y-4 px-4 py-4">
      {enCours && <OverlayChargement message="Enregistrement…" />}
      <Champ libelle="Nom complet" autoComplete="name" minLength={3} required value={nom} onChange={(e) => setNom(e.target.value)} />
      <Champ libelle="Adresse e-mail" value={profil?.email ?? ""} disabled aide="L'adresse e-mail sert à vous connecter et ne peut pas être modifiée ici." />
      <Champ
        libelle="Téléphone"
        type="tel"
        inputMode="tel"
        autoComplete="tel"
        value={telephone}
        onChange={(e) => setTelephone(e.target.value)}
      />
      {erreur && (
        <p role="alert" className="rounded-xl bg-erreur/10 px-4 py-3 text-sm text-erreur">
          {erreur}
        </p>
      )}
      <Bouton type="submit" disabled={enCours || nom.trim().length < 3}>
        Enregistrer
      </Bouton>
    </form>
  );
}
