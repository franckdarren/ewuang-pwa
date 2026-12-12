"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { apiEnvoyer, apiFetch } from "@/lib/apiFetch";
import { useAuthStore } from "@/stores/authStore";

/** Cœur « favori ». Hors connexion : renvoie vers la connexion, retour sur l'article. */
export function BoutonFavori({ articleId }: { articleId: string }) {
  const etat = useAuthStore((s) => s.etat);
  const [favori, setFavori] = useState<boolean | null>(null);
  const [enCours, setEnCours] = useState(false);

  useEffect(() => {
    if (etat !== "connecte") return;
    const controleur = new AbortController();
    apiFetch(`/favorites/check/${encodeURIComponent(articleId)}`, { signal: controleur.signal })
      .then(async (res) => {
        if (!res.ok) return;
        const o = (await res.json()) as Record<string, unknown>;
        setFavori(o.isFavorite === true);
      })
      .catch(() => undefined);
    return () => controleur.abort();
  }, [etat, articleId]);

  const classes =
    "flex h-11 w-11 items-center justify-center rounded-full bg-white text-erreur shadow-md ring-1 ring-bordure focus-visible:outline-2 focus-visible:outline-primaire";
  const coeur = (plein: boolean) => (
    <svg width="22" height="22" viewBox="0 0 24 24" fill={plein ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.8" aria-hidden>
      <path d="M12 20s-7-4.4-7-10a4 4 0 017-2.6A4 4 0 0119 10c0 5.6-7 10-7 10z" />
    </svg>
  );

  if (etat === "deconnecte") {
    return (
      <Link href={`/login?suite=/article/${articleId}`} aria-label="Se connecter pour ajouter aux favoris" className={classes}>
        {coeur(false)}
      </Link>
    );
  }

  async function basculer() {
    if (favori === null || enCours) return;
    const avant = favori;
    setFavori(!avant); // optimiste
    setEnCours(true);
    const r = avant
      ? await apiEnvoyer(`/favorites/remove/${encodeURIComponent(articleId)}`, "DELETE")
      : await apiEnvoyer("/favorites/add", "POST", { article_id: articleId });
    setEnCours(false);
    if (!r.ok) setFavori(avant);
  }

  return (
    <button
      type="button"
      onClick={basculer}
      disabled={favori === null}
      aria-pressed={favori ?? false}
      aria-label={favori ? "Retirer des favoris" : "Ajouter aux favoris"}
      className={classes}
    >
      {coeur(favori === true)}
    </button>
  );
}
