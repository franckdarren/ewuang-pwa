"use client";

import { useState, type FormEvent } from "react";
import { Icone, type NomIcone } from "@/components/ui/Icone";
import { OverlayChargement } from "@/components/ui/OverlayChargement";
import { afficherToast } from "@/components/ui/Toast";
import { apiEnvoyer } from "@/lib/apiFetch";
import { useAuthStore, type Profil } from "@/stores/authStore";

/**
 * « Informations personnelles » de `UserPage` d'ewg : champs grisés en
 * lecture ; « Modifier » (turquoise) les rend éditables sur place, devient
 * « Annuler » (rouge) et fait apparaître « Enregistrer ». L'e-mail, identifiant
 * de connexion, reste verrouillé.
 */
export function InfosPersonnelles({ profil }: { profil: Profil }) {
  const restaurer = useAuthStore((s) => s.restaurer);
  const boutique = profil.role === "Boutique";
  const [edition, setEdition] = useState(false);
  const [nom, setNom] = useState(profil.name ?? "");
  const [telephone, setTelephone] = useState(profil.phone ?? "");
  const [tente, setTente] = useState(false);
  const [enCours, setEnCours] = useState(false);
  const erreurNom = nom.trim() ? null : "Nom requis";

  function basculer() {
    if (edition) {
      // Annuler rend les valeurs enregistrées, comme `_populateFields`.
      setNom(profil.name ?? "");
      setTelephone(profil.phone ?? "");
      setTente(false);
    }
    setEdition(!edition);
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setTente(true);
    if (erreurNom) return;
    setEnCours(true);
    const r = await apiEnvoyer("/users/update", "PATCH", { name: nom.trim(), phone: telephone.trim() }, "Le profil n'a pas pu être enregistré.");
    if (r.ok) await restaurer(); // relit le profil à jour
    setEnCours(false);
    afficherToast(r.ok ? "Profil mis à jour" : r.message);
    if (r.ok) setEdition(false);
  }

  return (
    <section className="mt-5">
      {enCours && <OverlayChargement message="Enregistrement..." />}
      <div className="mb-2 flex items-center justify-between gap-2">
        <h2 className="truncate text-ewg-lg font-bold text-primaire">Informations personnelles</h2>
        <button
          type="button"
          onClick={basculer}
          className={`flex min-h-11 shrink-0 items-center gap-2 rounded-full px-3 text-ewg-base font-semibold ${
            edition ? "text-erreur hover:bg-erreur/5" : "text-secondaire-fonce hover:bg-secondaire/10"
          }`}
        >
          <Icone nom={edition ? "close" : "edit_outlined"} taille={18} />
          {edition ? "Annuler" : "Modifier"}
        </button>
      </div>

      <form onSubmit={handleSubmit} noValidate className="space-y-3.5">
        <ChampProfil
          id="nom"
          libelle={boutique ? "Nom de la boutique" : "Nom complet"}
          icone={boutique ? "storefront_outlined" : "person_outline"}
          valeur={nom}
          onChange={setNom}
          actif={edition}
          autoComplete={boutique ? "organization" : "name"}
          erreur={tente ? erreurNom : null}
        />
        <ChampProfil id="email" libelle="Adresse email" icone="email_outlined" valeur={profil.email ?? ""} actif={false} note="Non modifiable" />
        <ChampProfil id="telephone" libelle="Téléphone" icone="phone_outlined" valeur={telephone} onChange={setTelephone} actif={edition} type="tel" autoComplete="tel" />
        {edition && (
          <button
            type="submit"
            disabled={enCours}
            className="mt-6! h-13 w-full rounded-[14px] bg-primaire texte-bouton text-white disabled:bg-primaire/50 active:scale-[0.98]"
          >
            Enregistrer
          </button>
        )}
      </form>
    </section>
  );
}

type PropsChamp = {
  id: string;
  libelle: string;
  icone: NomIcone;
  valeur: string;
  actif: boolean;
  onChange?: (v: string) => void;
  type?: "text" | "tel";
  autoComplete?: string;
  note?: string;
  erreur?: string | null;
};

/** `_buildField` : arrondi 14, fond surfaceMuted (actif) ou primaire 3 % (verrouillé), libellé flottant, icône à 50 %. */
function ChampProfil({ id, libelle, icone, valeur, actif, onChange, type = "text", autoComplete, note, erreur }: PropsChamp) {
  return (
    <div>
      <div
        className={`flex items-center gap-3 rounded-[14px] border px-4 py-2.5 ${
          erreur ? "border-erreur" : actif ? "border-primaire/10 bg-surface" : "border-primaire/6 bg-primaire/3"
        }`}
      >
        <Icone nom={icone} taille={20} className="shrink-0 text-primaire/50" />
        <div className="min-w-0 flex-1">
          <label htmlFor={id} className="block truncate text-ewg-xs font-medium text-primaire/50">
            {libelle}
          </label>
          <input
            id={id}
            type={type}
            inputMode={type === "tel" ? "tel" : undefined}
            autoComplete={autoComplete}
            value={valeur}
            disabled={!actif}
            onChange={(e) => onChange?.(e.target.value)}
            placeholder={actif ? undefined : "—"}
            aria-invalid={erreur ? true : undefined}
            className={`w-full bg-transparent text-ewg-base font-medium outline-none placeholder:text-primaire/30 ${
              actif ? "text-primaire" : "text-primaire/50"
            }`}
          />
        </div>
        {note && <span className="shrink-0 text-ewg-xs text-primaire/30">{note}</span>}
      </div>
      {erreur && (
        <p role="alert" className="mt-1 pl-4 text-ewg-sm text-erreur">
          {erreur}
        </p>
      )}
    </div>
  );
}
