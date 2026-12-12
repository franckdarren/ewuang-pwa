"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Icone } from "@/components/ui/Icone";

/**
 * `RechercheBar` d'ewg : champ blanc arrondi 16, loupe grise qui passe au
 * turquoise au focus, bouton d'effacement, et sous le champ les 10 dernières
 * recherches (mémorisées sur l'appareil, comme `SearchHistoryService`).
 */

const CLE = "search_history";
const MAX = 10;

function lireHistorique(): string[] {
  try {
    const v: unknown = JSON.parse(localStorage.getItem(CLE) ?? "[]");
    return Array.isArray(v) ? v.filter((x): x is string => typeof x === "string").slice(0, MAX) : [];
  } catch {
    return [];
  }
}

function ecrireHistorique(h: string[]): void {
  try {
    localStorage.setItem(CLE, JSON.stringify(h.slice(0, MAX)));
  } catch {
    // Stockage indisponible : la recherche marche sans historique.
  }
}

export function BarreRecherche({ initiale = "" }: { initiale?: string }) {
  const router = useRouter();
  const [texte, setTexte] = useState(initiale);
  const [focus, setFocus] = useState(false);
  const [historique, setHistorique] = useState<string[]>([]);

  function rechercher(q: string) {
    const requete = q.trim();
    if (!requete) return;
    const h = [requete, ...lireHistorique().filter((x) => x !== requete)];
    ecrireHistorique(h);
    setHistorique(h);
    setFocus(false);
    router.push(`/recherche?q=${encodeURIComponent(requete)}`, { transitionTypes: ["nav-avant"] });
  }

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    rechercher(texte);
  }

  const afficherHistorique = focus && !texte && historique.length > 0;

  return (
    <div>
      <form onSubmit={handleSubmit} role="search" className="relative">
        <label htmlFor="recherche" className="sr-only">
          Rechercher un article
        </label>
        <span className={`pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 transition-colors ${focus ? "text-secondaire" : "text-texte-secondaire"}`}>
          <Icone nom="search_rounded" taille={22} />
        </span>
        <input
          id="recherche"
          type="search"
          enterKeyHint="search"
          autoComplete="off"
          value={texte}
          onChange={(e) => setTexte(e.target.value)}
          onFocus={() => {
            setHistorique(lireHistorique());
            setFocus(true);
          }}
          // Délai : laisser le toucher sur une suggestion aboutir avant de la masquer.
          onBlur={() => setTimeout(() => setFocus(false), 150)}
          placeholder="Que recherchez-vous ?"
          className="h-14 w-full rounded-2xl border border-transparent bg-white pl-12 pr-12 text-ewg-base font-medium text-primaire placeholder:text-texte-secondaire focus:border-secondaire/30 focus:outline-none [&::-webkit-search-cancel-button]:hidden"
        />
        {texte && (
          <button
            type="button"
            onClick={() => setTexte("")}
            aria-label="Effacer la recherche"
            className="absolute right-1 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center"
          >
            <span className="rounded-lg bg-texte-secondaire/10 p-2 text-texte-secondaire">
              <Icone nom="close" taille={16} />
            </span>
          </button>
        )}
      </form>
      {afficherHistorique && (
        <div className="fondu-phase mt-2">
          <div className="flex items-center">
            <p className="text-ewg-md font-semibold text-primaire">Recherches récentes</p>
            <button
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => {
                ecrireHistorique([]);
                setHistorique([]);
              }}
              className="ml-auto text-ewg-sm font-semibold text-secondaire-fonce"
            >
              Effacer
            </button>
          </div>
          <ul className="mt-1 flex flex-wrap gap-2">
            {historique.map((h) => (
              <li key={h}>
                <button
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => {
                    setTexte(h);
                    rechercher(h);
                  }}
                  className="flex items-center gap-1.5 rounded-full bg-white px-3 py-2 text-ewg-sm font-medium text-primaire"
                >
                  <Icone nom="history_rounded" taille={14} className="text-texte-secondaire" />
                  {h}
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
