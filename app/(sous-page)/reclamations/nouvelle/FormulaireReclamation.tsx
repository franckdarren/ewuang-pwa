"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { BandeauExplication, BoutonEnvoi, ChampForm, ChoixCommande, CLASSES_CHAMP, type ColisChoix } from "@/components/apresVente/ChampsApresVente";
import { Icone } from "@/components/ui/Icone";
import { ListeChargement, ListeErreur, ListeVide } from "@/components/ui/EtatsListe";
import { OverlayChargement } from "@/components/ui/OverlayChargement";
import { afficherToast } from "@/components/ui/Toast";
import { apiEnvoyer } from "@/lib/apiFetch";
import { lirePageCommandes } from "@/lib/commandes/types";
import { echeanceRetrait } from "@/lib/dates";
import { useApi } from "@/lib/useApi";
import { useAuthStore } from "@/stores/authStore";

/** `reclamations.description` est un VARCHAR(255) en base. */
const MAX_DESCRIPTION = 255;
/** Mêmes seuils que les validateurs d'ewg. */
const MIN_DESCRIPTION = 10;
const MIN_TELEPHONE = 6;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

type Props = { commandeId: string; numero: string; preteAt: string | null };

/**
 * `ReclamationCreatePage` d'ewg : bandeau turquoise d'explication, commande
 * (fixée ou à choisir), téléphone, description, bouton d'envoi 52 px.
 * Champs gris clair arrondis 12, icône turquoise, bord turquoise au focus.
 */
export function FormulaireReclamation({ commandeId, numero, preteAt }: Props) {
  const preselection = UUID.test(commandeId);
  const commandes = useApi(preselection ? null : "/commandes/user?page=1&limit=50", lirePageCommandes);
  const colis =
    commandes.etat === "ok"
      ? commandes.donnees.groupes.flatMap((g) => g.sousCommandes.map((s) => ({ id: s.id, numero: s.numero, statut: s.statut })))
      : [];

  if (!preselection && commandes.etat === "chargement") {
    return (
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-4">
        <ListeChargement />
      </main>
    );
  }
  if (!preselection && commandes.etat === "erreur") {
    return (
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-4">
        <ListeErreur message={commandes.message} onReessayer={commandes.recharger} />
      </main>
    );
  }
  if (!preselection && colis.length === 0) {
    return (
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-4">
        <ListeVide titre="Aucune commande" icone="receipt_long_outlined" action={{ libelle: "Voir mes commandes", href: "/commandes" }}>
          Une réclamation se rattache toujours à une commande. Passez d&apos;abord une commande, puis signalez le problème depuis le colis concerné.
        </ListeVide>
      </main>
    );
  }

  return <Formulaire commandeFixe={preselection ? { id: commandeId, numero } : null} colis={colis} preteAt={preteAt} />;
}

type PropsFormulaire = { commandeFixe: { id: string; numero: string } | null; colis: ColisChoix[]; preteAt: string | null };

function Formulaire({ commandeFixe, colis, preteAt }: PropsFormulaire) {
  const router = useRouter();
  const profil = useAuthStore((s) => s.profil);
  const [commande, setCommande] = useState(commandeFixe?.id ?? "");
  const [description, setDescription] = useState("");
  const [telephone, setTelephone] = useState(profil?.phone ?? "");
  const [tente, setTente] = useState(false);
  const [enCours, setEnCours] = useState(false);
  // Heure lue une fois à l'affichage : un rendu doit rester pur.
  const [maintenant] = useState(() => Date.now());
  const echeance = echeanceRetrait(preteAt);
  const horsDelai = echeance !== null && echeance.getTime() < maintenant;

  const erreurs = {
    commande: commande ? null : "Sélection requise",
    telephone: !telephone.trim() ? "Téléphone requis" : telephone.trim().length < MIN_TELEPHONE ? "Numéro trop court" : null,
    description: !description.trim()
      ? "Description requise"
      : description.trim().length < MIN_DESCRIPTION
        ? `Au moins ${MIN_DESCRIPTION} caractères`
        : null,
  };

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setTente(true);
    if (erreurs.commande || erreurs.telephone || erreurs.description) return;
    setEnCours(true);
    const r = await apiEnvoyer(
      "/reclamations/create",
      "POST",
      { commande_id: commande, description: description.trim(), phone: telephone.trim() },
      "La réclamation n'a pas pu être envoyée.",
    );
    setEnCours(false);
    if (!r.ok) return afficherToast(r.message);
    afficherToast("Votre réclamation a bien été envoyée.");
    router.replace("/reclamations");
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="mx-auto w-full max-w-3xl flex-1 px-4 pb-6 pt-6">
      {enCours && <OverlayChargement message="Envoi de la réclamation..." />}

      <BandeauExplication icone="report_problem_rounded">Signalez un problème lié à une commande. Notre équipe vous répondra rapidement.</BandeauExplication>

      {horsDelai && (
        <div className="mt-6 flex gap-2.5 rounded-xl border border-erreur/30 bg-erreur/7 p-3.5">
          <Icone nom="info_outline_rounded" taille={18} className="shrink-0 text-erreur" />
          <div className="text-ewg-sm leading-[1.4] text-texte-secondaire">
            <p className="text-ewg-md font-bold text-erreur">Délai de retrait dépassé</p>
            <p className="mt-1.5">
              Cette commande était à retirer en boutique et le délai est écoulé. Les dommages survenus après cette échéance ne peuvent plus être imputés à la boutique ni à Ewuang.
            </p>
            <p className="mt-1.5 font-semibold">Votre réclamation reste recevable si l&apos;article était non conforme ou défectueux dès sa remise.</p>
          </div>
        </div>
      )}

      <div className="mt-6">
        <ChoixCommande fixe={commandeFixe} colis={colis} valeur={commande} onChoisir={setCommande} erreur={tente ? erreurs.commande : null} />
      </div>

      <div className="mt-5">
        <ChampForm id="telephone" libelle="Téléphone de contact" icone="phone_outlined" erreur={tente ? erreurs.telephone : null}>
          <input
            id="telephone"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            value={telephone}
            onChange={(e) => setTelephone(e.target.value)}
            placeholder="Ex. 077XXXXXX"
            className={CLASSES_CHAMP}
          />
        </ChampForm>
      </div>

      <div className="mt-5">
        <ChampForm id="description" libelle="Description du problème" icone="edit_note_rounded" erreur={tente ? erreurs.description : null}>
          <textarea
            id="description"
            rows={5}
            maxLength={MAX_DESCRIPTION}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Décrivez le problème rencontré..."
            className={`${CLASSES_CHAMP} resize-none`}
          />
        </ChampForm>
        <p className="mt-1 text-right text-ewg-xs text-texte-secondaire">
          {description.length}/{MAX_DESCRIPTION}
        </p>
      </div>

      <BoutonEnvoi enCours={enCours}>Envoyer la réclamation</BoutonEnvoi>
    </form>
  );
}
