"use client";

import Link from "next/link";
import { CarteArticle } from "@/components/catalogue/CarteArticle";
import { ListeChargement, ListeErreur, ListeVide } from "@/components/ui/EtatsListe";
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

export function ListeFavoris() {
  const r = useApi("/favorites/list?limit=100", lireFavoris);
  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-4">
      {r.etat === "chargement" && <ListeChargement />}
      {r.etat === "erreur" && <ListeErreur message={r.message} onReessayer={r.recharger} />}
      {r.etat === "ok" && r.donnees.length === 0 && (
        <ListeVide titre="Aucun favori">
          Touchez le cœur d&apos;un article pour le retrouver ici.{" "}
          <Link href="/articles" className="font-semibold text-primaire underline">
            Voir les articles
          </Link>
        </ListeVide>
      )}
      {r.etat === "ok" && r.donnees.length > 0 && (
        <ul className="grid grid-cols-2 gap-3 md:grid-cols-4">
          {r.donnees.map((a) => (
            <li key={a.id}>
              <CarteArticle article={a} stockConnu={false} />
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
