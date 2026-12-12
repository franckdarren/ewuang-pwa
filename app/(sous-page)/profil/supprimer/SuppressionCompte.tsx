"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Confirmation } from "@/components/ui/Confirmation";
import { Icone } from "@/components/ui/Icone";
import { OverlayChargement } from "@/components/ui/OverlayChargement";
import { afficherToast } from "@/components/ui/Toast";
import { apiFetch, messageErreur } from "@/lib/apiFetch";
import { lireListe, lireObjet, lireTexte } from "@/lib/catalogue/types";
import { useAuthStore } from "@/stores/authStore";

/** Mot exigé par le serveur dans le corps de la requête. */
const MOT_CONFIRMATION = "SUPPRIMER";

/**
 * Suppression du compte, comme dans `ConfidentialiteScreen` d'ewg : une ligne
 * rouge « Supprimer mon compte », puis une confirmation (« Supprimer votre
 * compte ? » / Annuler / Supprimer). Un engagement en cours (commande,
 * livraison, litige) diffère la suppression : on en affiche les raisons.
 */
export function SuppressionCompte() {
  const router = useRouter();
  const deconnecter = useAuthStore((s) => s.deconnecter);
  const [confirmer, setConfirmer] = useState(false);
  const [raisons, setRaisons] = useState<string[] | null>(null);
  const [enCours, setEnCours] = useState(false);

  async function supprimer() {
    setConfirmer(false);
    setRaisons(null);
    setEnCours(true);
    try {
      const res = await apiFetch("/users/me/delete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ confirmation: MOT_CONFIRMATION }),
      });
      if (res.status === 409) {
        // Engagements en cours : la demande est enregistrée côté serveur.
        const o = lireObjet(await res.json());
        setRaisons(lireListe(o.blocages).map((b) => lireTexte(b)).filter((b): b is string => !!b));
        return;
      }
      if (!res.ok) {
        afficherToast(await messageErreur(res, "La suppression a échoué. Réessayez."));
        return;
      }
      await deconnecter();
      router.replace("/?compte=supprime");
    } catch {
      afficherToast("Connexion au serveur impossible. Rien n'a été supprimé.");
    } finally {
      setEnCours(false);
    }
  }

  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-4">
      {enCours && <OverlayChargement message="Suppression en cours…" />}

      <p className="px-1 pb-1 pt-4 text-ewg-sm font-bold tracking-[0.5px] text-primaire">MON COMPTE</p>
      <button
        type="button"
        onClick={() => setConfirmer(true)}
        className="flex w-full items-start gap-4 rounded-[14px] px-3 py-3 text-left hover:bg-erreur/5"
      >
        <Icone nom="delete_forever_outlined" taille={24} className="mt-0.5 shrink-0 text-erreur" />
        <span>
          <span className="block text-ewg-lg font-semibold text-erreur">Supprimer mon compte</span>
          <span className="mt-0.5 block text-ewg-base text-texte-secondaire">Efface définitivement votre profil et vos données personnelles.</span>
        </span>
      </button>

      {raisons && (
        <div role="alert" className="fondu-phase mt-4 rounded-[14px] border border-attention/25 bg-attention/8 p-4">
          <p className="flex items-center gap-2 text-ewg-base font-bold text-attention">
            <Icone nom="hourglass_bottom_rounded" taille={20} />
            Suppression impossible pour le moment
          </p>
          <p className="mt-2 whitespace-pre-line text-ewg-md leading-normal text-texte-secondaire">
            {raisons.length === 0
              ? "Un engagement est encore en cours sur votre compte."
              : `${raisons.join("\n\n")}\n\nVotre demande a été enregistrée : relancez la suppression une fois ces points réglés.`}
          </p>
        </div>
      )}

      {confirmer && (
        <Confirmation
          titre="Supprimer votre compte ?"
          texte="Votre profil, vos messages, vos adresses et votre numéro seront effacés définitivement. Les montants et dates de vos commandes sont conservés pour des raisons comptables, mais sans votre nom ni vos coordonnées. Cette action est irréversible."
          action="Supprimer"
          onAnnuler={() => setConfirmer(false)}
          onConfirmer={() => void supprimer()}
        />
      )}
    </main>
  );
}
