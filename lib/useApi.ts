"use client";

import { useCallback, useEffect, useState } from "react";
import { apiFetch, messageErreur } from "@/lib/apiFetch";
import { useAuthStore } from "@/stores/authStore";

/**
 * Lecture authentifiée côté client, pour les écrans propres à l'utilisateur
 * (commandes, réclamations…) — non mis en cache, non rendus par le serveur.
 *
 * N'appelle l'API qu'une fois la session restaurée. `lire` transforme la
 * réponse brute ; il doit être stable (défini hors du composant) pour ne pas
 * relancer la requête à chaque rendu.
 *
 * Chaque résultat est rangé avec la clé de la requête qui l'a produit : quand
 * le chemin change (page suivante) ou sur `recharger()`, l'état « chargement »
 * se déduit de la clé — sans remise à zéro synchrone dans l'effet.
 */

export type EtatApi<T> =
  | { etat: "chargement" }
  | { etat: "erreur"; message: string }
  | { etat: "ok"; donnees: T };

type Resultat<T> = { cle: string } & ({ etat: "erreur"; message: string } | { etat: "ok"; donnees: T });

export function useApi<T>(chemin: string | null, lire: (brut: unknown) => T): EtatApi<T> & { recharger: () => void } {
  const session = useAuthStore((s) => s.etat);
  const [version, setVersion] = useState(0);
  const [resultat, setResultat] = useState<Resultat<T> | null>(null);
  const recharger = useCallback(() => setVersion((v) => v + 1), []);
  const cle = `${chemin}#${version}`;

  useEffect(() => {
    if (session !== "connecte" || !chemin) return;
    const controleur = new AbortController();
    apiFetch(chemin, { signal: controleur.signal, cache: "no-store" })
      .then(async (res) => {
        if (!res.ok) {
          const message = await messageErreur(res, "Chargement impossible. Réessayez.");
          setResultat({ cle, etat: "erreur", message });
          return;
        }
        setResultat({ cle, etat: "ok", donnees: lire(await res.json()) });
      })
      .catch((err: unknown) => {
        if (err instanceof DOMException && err.name === "AbortError") return;
        setResultat({ cle, etat: "erreur", message: "Connexion au serveur impossible. Vérifiez votre réseau." });
      });
    return () => controleur.abort();
  }, [session, chemin, lire, cle]);

  if (!resultat || resultat.cle !== cle) return { etat: "chargement", recharger };
  return resultat.etat === "ok"
    ? { etat: "ok", donnees: resultat.donnees, recharger }
    : { etat: "erreur", message: resultat.message, recharger };
}
