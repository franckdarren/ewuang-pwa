"use client";

import { useSyncExternalStore, useState } from "react";

/**
 * Explique l'installation sur iOS, où Safari ne propose jamais d'installer une
 * PWA de lui-même : Partager → « Sur l'écran d'accueil ». Sans installation,
 * pas de notifications push sur iOS.
 *
 * Affiché sur Safari iOS non installé, jusqu'à ce que l'utilisateur le ferme
 * (mémorisé localement — une préférence d'affichage, rien de sensible).
 */

const CLE_FERMEE = "ewg-aide-installation-fermee";

function doitAfficher(): boolean {
  const ua = navigator.userAgent;
  const ios = /iPhone|iPad|iPod/.test(ua) || (ua.includes("Macintosh") && navigator.maxTouchPoints > 1);
  // Chrome/Firefox iOS (CriOS/FxiOS) ne savent pas installer une PWA.
  const safari = !/CriOS|FxiOS|EdgiOS/.test(ua);
  const installee =
    window.matchMedia("(display-mode: standalone)").matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true;
  let fermee = false;
  try {
    fermee = localStorage.getItem(CLE_FERMEE) === "1";
  } catch {
    // Stockage bloqué (navigation privée) : on affiche.
  }
  return ios && safari && !installee && !fermee;
}

const sAbonner = () => () => {};

export function AideInstallation() {
  const visibleAuChargement = useSyncExternalStore(sAbonner, doitAfficher, () => false);
  const [fermee, setFermee] = useState(false);

  if (!visibleAuChargement || fermee) return null;

  function fermer() {
    setFermee(true);
    try {
      localStorage.setItem(CLE_FERMEE, "1");
    } catch {
      // Sans stockage, l'aide réapparaîtra à la prochaine visite : acceptable.
    }
  }

  return (
    <aside
      role="dialog"
      aria-labelledby="aide-installation-titre"
      className="fixed inset-x-3 z-50 rounded-2xl bg-primaire p-4 text-white shadow-xl"
      // Au-dessus de la barre d'onglets (4 rem) de la coquille.
      style={{ bottom: "calc(env(safe-area-inset-bottom) + 4.75rem)" }}
    >
      <div className="flex items-start gap-3">
        {/* eslint-disable-next-line @next/next/no-img-element -- icône locale de 48 px, déjà en cache */}
        <img src="/icons/Icon-192.png" alt="" width={48} height={48} className="rounded-xl" />
        <div className="flex-1">
          <h2 id="aide-installation-titre" className="font-semibold">
            Installez Ewuang sur votre iPhone
          </h2>
          <p className="mt-1 text-sm text-white/85">
            Touchez{" "}
            <span aria-label="le bouton Partager" className="inline-flex align-middle">
              <IconePartager />
            </span>{" "}
            puis <strong>« Sur l&apos;écran d&apos;accueil »</strong>. Vous recevrez aussi vos notifications de
            commande.
          </p>
        </div>
        <button
          type="button"
          onClick={fermer}
          aria-label="Fermer"
          className="-m-1 rounded-full p-2 text-white/80 hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-white"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
            <path d="M6 6l12 12M18 6L6 18" />
          </svg>
        </button>
      </div>
    </aside>
  );
}

function IconePartager() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
      <path d="M12 3v12M8 7l4-4 4 4" />
      <path d="M5 12v7a2 2 0 002 2h10a2 2 0 002-2v-7" />
    </svg>
  );
}
