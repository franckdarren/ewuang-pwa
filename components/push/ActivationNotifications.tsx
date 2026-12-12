"use client";

import { useEffect, useState } from "react";
import { activerPush, lireEtatPush, type EtatPush } from "@/lib/push/client";

/**
 * Encart d'activation des notifications. Le bouton porte le geste exigé par
 * iOS ; on ne demande jamais la permission sans lui. Ne s'affiche que quand
 * il y a quelque chose à dire.
 */
export function ActivationNotifications() {
  const [etat, setEtat] = useState<EtatPush | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [enCours, setEnCours] = useState(false);

  useEffect(() => {
    let actif = true;
    lireEtatPush()
      .then((e) => actif && setEtat(e))
      .catch(() => actif && setEtat("non-supporte"));
    return () => {
      actif = false;
    };
  }, []);

  async function activer() {
    setEnCours(true);
    setMessage(null);
    const erreur = await activerPush();
    setEnCours(false);
    if (erreur) setMessage(erreur);
    setEtat(await lireEtatPush().catch(() => "non-supporte" as const));
  }

  if (etat === null || etat === "non-supporte" || etat === "actif") return null;

  return (
    <section className="rounded-2xl bg-primaire p-4 text-white" aria-labelledby="titre-activation-notifs">
      <h2 id="titre-activation-notifs" className="font-semibold">
        Suivez vos commandes en temps réel
      </h2>
      {etat === "a-installer" && (
        <p className="mt-1 text-sm text-white/85">
          Sur iPhone, les notifications fonctionnent une fois Ewuang installé : touchez Partager, puis « Sur l&apos;écran
          d&apos;accueil », et ouvrez l&apos;application depuis son icône.
        </p>
      )}
      {etat === "refuse" && (
        <p className="mt-1 text-sm text-white/85">
          Les notifications sont bloquées pour Ewuang. Autorisez-les dans les réglages de votre appareil ou de votre
          navigateur.
        </p>
      )}
      {etat === "inactif" && (
        <>
          <p className="mt-1 text-sm text-white/85">
            Commande prête, colis en route, nouveau message : soyez prévenu même application fermée.
          </p>
          <button
            type="button"
            onClick={activer}
            disabled={enCours}
            className="mt-3 rounded-xl bg-tertiaire px-4 py-2.5 font-semibold text-primaire disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
          >
            {enCours ? "Activation…" : "Activer les notifications"}
          </button>
        </>
      )}
      {message && (
        <p role="alert" className="mt-2 text-sm font-medium text-tertiaire">
          {message}
        </p>
      )}
    </section>
  );
}
