"use client";

import { ListeChargement, ListeErreur } from "@/components/ui/EtatsListe";
import { lireArticle } from "@/lib/catalogue/types";
import { useApi } from "@/lib/useApi";
import { useAuthStore } from "@/stores/authStore";
import { FormulaireArticle } from "../FormulaireArticle";

/**
 * Charge l'article frais (pas le cache du catalogue : la boutique doit voir
 * ce qu'elle vient d'enregistrer), et vérifie qu'il est bien à elle avant
 * d'afficher le formulaire — l'API refuserait de toute façon l'écriture.
 */
export function ModifierArticle({ articleId }: { articleId: string }) {
  const boutiqueId = useAuthStore((s) => s.profil?.boutique_id ?? s.profil?.id ?? null);
  const r = useApi(`/articles/${encodeURIComponent(articleId)}`, lireArticle);

  if (r.etat === "chargement") return <ListeChargement lignes={2} />;
  if (r.etat === "erreur") return <ListeErreur message={r.message} onReessayer={r.recharger} />;
  if (!r.donnees || r.donnees.user_id !== boutiqueId) {
    return <p className="rounded-2xl bg-white p-6 text-center text-sm ring-1 ring-bordure">Article introuvable dans votre boutique.</p>;
  }
  return <FormulaireArticle key={r.donnees.id} article={r.donnees} />;
}
