"use client";

import { GrilleProduits, GrilleSquelette } from "@/components/catalogue/Rangees";
import { ListeErreur, ListeVide } from "@/components/ui/EtatsListe";
import { lireArticle, lireListe, lireObjet, type Article } from "@/lib/catalogue/types";
import { useApi } from "@/lib/useApi";

/** `favorites/list` renvoie `{ favorite_id, article: { …, boutique } }`. */
function lireFavoris(v: unknown): Article[] {
  return lireListe(lireObjet(v).favorites)
    .map((f) => {
      const a = lireObjet(lireObjet(f).article);
      return lireArticle({ ...a, vendeur: a.boutique });
    })
    .filter((a): a is Article => a !== null);
}

/** `FavoritesPage` d'ewg : grille de `ProductCardUnified`, `EmptyState` cœur avec « Explorer le catalogue ». */
export function ListeFavoris() {
  const r = useApi("/favorites/list?limit=100", lireFavoris);
  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-4">
      {r.etat === "chargement" && <GrilleSquelette />}
      {r.etat === "erreur" && <ListeErreur message={r.message} onReessayer={r.recharger} />}
      {r.etat === "ok" && r.donnees.length === 0 && (
        <ListeVide titre="Aucun favori" icone="favorite_border" action={{ libelle: "Explorer le catalogue", href: "/articles" }}>
          {"Ajoutez des articles à vos favoris\npour les retrouver ici."}
        </ListeVide>
      )}
      {r.etat === "ok" && r.donnees.length > 0 && (
        <div className="fondu-phase">
          <GrilleProduits articles={r.donnees} stockConnu={false} />
        </div>
      )}
    </main>
  );
}
