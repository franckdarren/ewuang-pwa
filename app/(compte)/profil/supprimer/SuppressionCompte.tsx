"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Bouton } from "@/components/ui/Bouton";
import { Champ } from "@/components/ui/Champ";
import { OverlayChargement } from "@/components/ui/OverlayChargement";
import { apiFetch, messageErreur } from "@/lib/apiFetch";
import { lireListe, lireObjet, lireTexte } from "@/lib/catalogue/types";
import { useAuthStore } from "@/stores/authStore";

/** Le serveur exige ce mot exact : une suppression irréversible ne part pas d'un clic. */
const MOT_CONFIRMATION = "SUPPRIMER";

export function SuppressionCompte() {
  const router = useRouter();
  const deconnecter = useAuthStore((s) => s.deconnecter);
  const [saisie, setSaisie] = useState("");
  const [erreur, setErreur] = useState<string | null>(null);
  const [blocages, setBlocages] = useState<string[]>([]);
  const [enCours, setEnCours] = useState(false);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (saisie !== MOT_CONFIRMATION) return;
    setErreur(null);
    setBlocages([]);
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
        setBlocages(lireListe(o.blocages).map((b) => lireTexte(b)).filter((b): b is string => !!b));
        setErreur(lireTexte(o.error) ?? "Votre compte ne peut pas encore être supprimé.");
        return;
      }
      if (!res.ok) {
        setErreur(await messageErreur(res, "La suppression a échoué. Réessayez."));
        return;
      }
      await deconnecter();
      router.replace("/?compte=supprime");
    } catch {
      setErreur("Connexion au serveur impossible. Rien n'a été supprimé.");
    } finally {
      setEnCours(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="mx-auto w-full max-w-md flex-1 space-y-4 px-4 py-4">
      {enCours && <OverlayChargement message="Suppression du compte…" />}
      <div className="space-y-2 rounded-2xl bg-white p-4 text-sm ring-1 ring-bordure">
        <p className="font-semibold text-erreur">Cette action est définitive.</p>
        <p>
          Votre profil, vos coordonnées, vos messages, vos favoris et vos notifications seront effacés. Vos commandes
          et paiements sont conservés sous forme anonyme, comme la loi l&apos;exige.
        </p>
        <p className="text-texte-secondaire">
          La suppression est refusée tant qu&apos;une commande, une livraison ou un litige est en cours ; votre
          demande est alors enregistrée.
        </p>
      </div>
      <Champ
        libelle={`Pour confirmer, tapez ${MOT_CONFIRMATION}`}
        autoComplete="off"
        autoCapitalize="characters"
        value={saisie}
        onChange={(e) => setSaisie(e.target.value)}
      />
      {erreur && (
        <div role="alert" className="rounded-xl bg-erreur/10 px-4 py-3 text-sm text-erreur">
          <p>{erreur}</p>
          {blocages.length > 0 && (
            <ul className="mt-2 list-disc pl-5">
              {blocages.map((b) => (
                <li key={b}>{b}</li>
              ))}
            </ul>
          )}
        </div>
      )}
      <Bouton type="submit" disabled={enCours || saisie !== MOT_CONFIRMATION} className="bg-erreur! hover:bg-erreur/90! disabled:bg-erreur/40!">
        Supprimer définitivement mon compte
      </Bouton>
    </form>
  );
}
