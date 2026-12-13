"use client";

import { useState } from "react";
import { GrilleProduits } from "@/components/catalogue/Rangees";
import { Icone } from "@/components/ui/Icone";
import { ListeVide } from "@/components/ui/EtatsListe";
import type { Article } from "@/lib/catalogue/types";
import { normaliser } from "@/lib/statuts";

/** « Articles » de la vitrine : recherche locale dans les articles de la boutique, puis la grille. */
export function ArticlesVitrine({ articles }: { articles: Article[] }) {
  const [saisie, setSaisie] = useState("");
  const q = normaliser(saisie);
  const visibles = q ? articles.filter((a) => normaliser(a.nom).includes(q)) : articles;

  return (
    <section>
      <h2 className="flex items-center gap-2 text-ewg-lg font-bold text-primaire">
        <Icone nom="grid_view_rounded" taille={20} className="text-secondaire" />
        Articles
      </h2>
      <div className="mb-2 mt-3 flex items-center rounded-[14px] bg-white shadow-[0_2px_8px_rgb(0_0_0/0.05)]">
        <Icone nom="search_rounded" taille={22} className="ml-3 shrink-0 text-secondaire" />
        <label htmlFor="recherche-vitrine" className="sr-only">
          Rechercher un article dans cette boutique
        </label>
        <input
          id="recherche-vitrine"
          type="search"
          enterKeyHint="search"
          value={saisie}
          onChange={(e) => setSaisie(e.target.value)}
          placeholder="Rechercher un article dans cette boutique..."
          className="h-13 min-w-0 flex-1 bg-transparent px-3 text-base text-primaire outline-none placeholder:text-ewg-md placeholder:text-primaire/50 [&::-webkit-search-cancel-button]:hidden"
        />
        {saisie && (
          <button type="button" onClick={() => setSaisie("")} aria-label="Effacer la recherche" className="flex h-11 w-11 items-center justify-center text-primaire/60">
            <Icone nom="close_rounded" taille={20} />
          </button>
        )}
      </div>

      {visibles.length === 0 ? (
        <ListeVide titre={q ? "Aucun résultat" : "Aucun article disponible"} icone={q ? "search_off_rounded" : "inventory_2_outlined"}>
          {q ? "Aucun article de cette boutique ne correspond\nà votre recherche." : "Cette boutique n'a encore rien mis en vente."}
        </ListeVide>
      ) : (
        <div className="mt-2">
          <GrilleProduits articles={visibles} />
        </div>
      )}
    </section>
  );
}
