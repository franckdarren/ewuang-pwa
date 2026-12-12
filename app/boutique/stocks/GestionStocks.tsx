"use client";

import Image from "next/image";
import { useState } from "react";
import { ListeChargement, ListeErreur, ListeVide } from "@/components/ui/EtatsListe";
import { imageArticle } from "@/components/catalogue/CarteArticle";
import { apiEnvoyer } from "@/lib/apiFetch";
import { lireArticles, type Article } from "@/lib/catalogue/types";
import { libelleVariation } from "@/lib/format";
import { useApi } from "@/lib/useApi";
import { useAuthStore } from "@/stores/authStore";

/** Sous ce seuil, une ligne est signalée (même valeur que l'alerte par défaut de `stocks/low-stock`). */
const SEUIL_BAS = 5;

/**
 * Stocks de la boutique. Un article à variantes a un stock **calculé** par le
 * serveur à partir de ses variantes : on ne modifie que les variantes. Un
 * article sans variante se modifie directement.
 */
export function GestionStocks() {
  const boutiqueId = useAuthStore((s) => s.profil?.boutique_id ?? s.profil?.id ?? null);
  const r = useApi(boutiqueId ? `/articles/user/${encodeURIComponent(boutiqueId)}` : null, lireArticles);

  if (r.etat === "chargement") return <ListeChargement />;
  if (r.etat === "erreur") return <ListeErreur message={r.message} onReessayer={r.recharger} />;

  // Les articles les plus urgents d'abord.
  const articles = [...r.donnees].sort((a, b) => stockMin(a) - stockMin(b));
  const enAlerte = articles.filter((a) => stockMin(a) < SEUIL_BAS).length;

  return (
    <div className="space-y-3">
      <h1 className="text-xl font-bold text-primaire">Stocks</h1>
      {enAlerte > 0 && (
        <p className="rounded-xl bg-erreur/10 px-4 py-3 text-sm text-erreur">
          {enAlerte} article{enAlerte > 1 ? "s" : ""} en rupture ou sous {SEUIL_BAS} unités.
        </p>
      )}
      {articles.length === 0 && <ListeVide titre="Aucun article en vente" />}
      {articles.map((a) => (
        <CarteStock key={a.id} article={a} />
      ))}
    </div>
  );
}

function stockMin(a: Article): number {
  return a.variations.length > 0 ? Math.min(...a.variations.map((v) => v.stock)) : a.stock;
}

function CarteStock({ article }: { article: Article }) {
  const image = imageArticle(article);
  return (
    <article className="space-y-2 rounded-2xl bg-white p-3 ring-1 ring-bordure">
      <header className="flex items-center gap-3">
        <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-lg bg-surface">
          {image && <Image src={image} alt="" fill sizes="48px" className="object-cover" />}
        </div>
        <p className="min-w-0 flex-1 truncate font-semibold">{article.nom}</p>
      </header>
      {article.variations.length > 0 ? (
        <ul className="divide-y divide-bordure">
          {article.variations.map((v) => (
            <LigneStock
              key={v.id}
              libelle={libelleVariation(v) || "Standard"}
              initial={v.stock}
              chemin={`/stocks/update/${v.id}`}
              corps={(n) => ({ quantite: n })}
            />
          ))}
        </ul>
      ) : (
        <ul>
          <LigneStock libelle="Stock" initial={article.stock} chemin={`/articles/update/${article.id}`} corps={(n) => ({ stock: n })} />
        </ul>
      )}
    </article>
  );
}

type PropsLigne = { libelle: string; initial: number; chemin: string; corps: (n: number) => Record<string, number> };

function LigneStock({ libelle, initial, chemin, corps }: PropsLigne) {
  const [enregistre, setEnregistre] = useState(initial);
  const [saisie, setSaisie] = useState(String(initial));
  const [etat, setEtat] = useState<"repos" | "envoi" | "ok" | "erreur">("repos");
  const [message, setMessage] = useState<string | null>(null);
  const valeur = Number(saisie);
  const valide = saisie !== "" && Number.isInteger(valeur) && valeur >= 0 && valeur <= 100000;
  const modifie = valide && valeur !== enregistre;

  async function enregistrer() {
    if (!modifie) return;
    setEtat("envoi");
    setMessage(null);
    const r = await apiEnvoyer(chemin, "PATCH", corps(valeur), "Le stock n'a pas pu être enregistré.");
    if (!r.ok) {
      setEtat("erreur");
      return setMessage(r.message);
    }
    setEnregistre(valeur);
    setEtat("ok");
  }

  const couleur = enregistre === 0 ? "text-erreur" : enregistre < SEUIL_BAS ? "text-[#8a5300]" : "text-texte-secondaire";

  return (
    <li className="py-2">
      <div className="flex items-center gap-2">
        <span className="min-w-0 flex-1 truncate text-sm">
          {libelle}
          <span className={`ml-2 text-xs font-semibold ${couleur}`}>{enregistre === 0 ? "Rupture" : `${enregistre} en stock`}</span>
        </span>
        <label className="sr-only" htmlFor={`${chemin}-q`}>
          Nouvelle quantité pour {libelle}
        </label>
        <input
          id={`${chemin}-q`}
          type="number"
          inputMode="numeric"
          min={0}
          max={100000}
          value={saisie}
          onChange={(e) => {
            setSaisie(e.target.value);
            setEtat("repos");
          }}
          className="h-11 w-20 rounded-xl border border-bordure text-center text-base tabular-nums focus:outline-none focus:ring-2 focus:ring-primaire/40"
        />
        <button
          type="button"
          onClick={enregistrer}
          disabled={!modifie || etat === "envoi"}
          className="h-11 rounded-xl bg-primaire px-3 text-sm font-semibold text-white disabled:bg-primaire/30"
        >
          {etat === "envoi" ? "…" : etat === "ok" && !modifie ? "✓" : "OK"}
        </button>
      </div>
      {message && (
        <p role="alert" className="mt-1 text-xs text-erreur">
          {message}
        </p>
      )}
    </li>
  );
}
