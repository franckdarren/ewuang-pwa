"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { BandeauExplication, BoutonEnvoi, ChampForm, ChoixCommande, CLASSES_CHAMP, type ColisChoix } from "@/components/apresVente/ChampsApresVente";
import { ListeChargement, ListeErreur, ListeVide } from "@/components/ui/EtatsListe";
import { OverlayChargement } from "@/components/ui/OverlayChargement";
import { afficherToast } from "@/components/ui/Toast";
import { apiEnvoyer } from "@/lib/apiFetch";
import { STATUTS_REMBOURSABLES } from "@/lib/apresVente/types";
import { lirePageCommandes } from "@/lib/commandes/types";
import { useApi } from "@/lib/useApi";

/** Mêmes bornes que le validateur et le `maxLength` d'ewg. */
const MIN_MOTIF = 5;
const MAX_MOTIF = 1000;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * `RemboursementCreatePage` d'ewg : bandeau (délai de 72 h du vendeur),
 * commande fixée ou à choisir parmi les seules commandes remboursables, motif,
 * bouton d'envoi. Les refus du serveur (non éligible, demande déjà en cours,
 * délai de carence après un rejet) s'affichent tels quels.
 */
export function FormulaireRemboursement({ commandeId, numero }: { commandeId: string; numero: string }) {
  const preselection = UUID.test(commandeId);
  const commandes = useApi(preselection ? null : "/commandes/user?page=1&limit=50", lirePageCommandes);
  const toutes: ColisChoix[] =
    commandes.etat === "ok"
      ? commandes.donnees.groupes.flatMap((g) => g.sousCommandes.map((s) => ({ id: s.id, numero: s.numero, statut: s.statut })))
      : [];
  const eligibles = toutes.filter((c) => STATUTS_REMBOURSABLES.includes(c.statut));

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
  if (!preselection && eligibles.length === 0) {
    return (
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-4">
        <ListeVide
          titre={toutes.length === 0 ? "Aucune commande" : "Aucune commande remboursable"}
          icone="receipt_long_outlined"
          action={{ libelle: "Voir mes commandes", href: "/commandes" }}
        >
          {toutes.length === 0
            ? "Une demande de remboursement se rattache toujours à une commande. Passez d'abord une commande."
            : "Seule une commande payée et non encore remboursée peut faire l'objet d'une demande."}
        </ListeVide>
      </main>
    );
  }

  return <Formulaire commandeFixe={preselection ? { id: commandeId, numero } : null} colis={eligibles} />;
}

function Formulaire({ commandeFixe, colis }: { commandeFixe: { id: string; numero: string } | null; colis: ColisChoix[] }) {
  const router = useRouter();
  const [commande, setCommande] = useState(commandeFixe?.id ?? "");
  const [motif, setMotif] = useState("");
  const [tente, setTente] = useState(false);
  const [enCours, setEnCours] = useState(false);

  const erreurs = {
    commande: commande ? null : "Sélection requise",
    motif: !motif.trim() ? "Motif requis" : motif.trim().length < MIN_MOTIF ? `Au moins ${MIN_MOTIF} caractères` : null,
  };

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setTente(true);
    if (erreurs.commande || erreurs.motif) return;
    setEnCours(true);
    const r = await apiEnvoyer("/remboursements/create", "POST", { commande_id: commande, motif: motif.trim() }, "La demande n'a pas pu être envoyée.");
    setEnCours(false);
    if (!r.ok) return afficherToast(r.message);
    afficherToast("Demande de remboursement envoyée");
    router.replace("/remboursements");
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="mx-auto w-full max-w-3xl flex-1 px-4 pb-6 pt-6">
      {enCours && <OverlayChargement message="Envoi de la demande..." />}

      <BandeauExplication icone="account_balance_wallet_outlined">
        Le vendeur dispose de 72h pour répondre. En cas de désaccord, l&apos;administration tranchera.
      </BandeauExplication>

      <div className="mt-6">
        <ChoixCommande fixe={commandeFixe} colis={colis} valeur={commande} onChoisir={setCommande} erreur={tente ? erreurs.commande : null} />
      </div>

      <div className="mt-5">
        <ChampForm id="motif" libelle="Motif du remboursement" icone="edit_note_rounded" erreur={tente ? erreurs.motif : null}>
          <textarea
            id="motif"
            rows={5}
            maxLength={MAX_MOTIF}
            value={motif}
            onChange={(e) => setMotif(e.target.value)}
            placeholder="Expliquez pourquoi vous demandez un remboursement…"
            className={`${CLASSES_CHAMP} resize-none`}
          />
        </ChampForm>
        <p className="mt-1 text-right text-ewg-xs text-texte-secondaire">
          {motif.length}/{MAX_MOTIF}
        </p>
      </div>

      <BoutonEnvoi enCours={enCours}>Envoyer la demande</BoutonEnvoi>
    </form>
  );
}
