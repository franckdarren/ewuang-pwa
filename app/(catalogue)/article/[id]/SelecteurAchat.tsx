"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Bouton } from "@/components/ui/Bouton";
import { SelecteurQuantite } from "@/components/ui/SelecteurQuantite";
import type { Article } from "@/lib/catalogue/types";
import { libelleVariation, prixEffectif, stockDisponible } from "@/lib/format";
import { cleLigne, usePanierStore } from "@/stores/panierStore";

type Props = { article: Article; image: string | null };

/** Choix de la variante et de la quantité, ajout au panier. */
export function SelecteurAchat({ article, image }: Props) {
  const router = useRouter();
  const ajouter = usePanierStore((s) => s.ajouter);
  const aVariations = article.variations.length > 0;
  const [variationId, setVariationId] = useState<string | null>(
    // Une seule variante disponible : présélectionnée.
    article.variations.filter((v) => v.stock > 0).length === 1
      ? (article.variations.find((v) => v.stock > 0)?.id ?? null)
      : null,
  );
  const [quantite, setQuantite] = useState(1);
  const [message, setMessage] = useState<string | null>(null);

  const variation = article.variations.find((v) => v.id === variationId) ?? null;
  const stock = aVariations && !variation ? null : stockDisponible(article, variation);
  const epuise = aVariations ? article.variations.every((v) => v.stock <= 0) : article.stock <= 0;
  const peutAjouter = !epuise && (!aVariations || variation !== null) && (stock ?? 0) > 0;

  function choisir(id: string) {
    setVariationId(id);
    setQuantite(1);
    setMessage(null);
  }

  function ajouterAuPanier(): boolean {
    if (!peutAjouter || stock === null) return false;
    const cle = cleLigne({ articleId: article.id, variationId: variation?.id ?? null });
    const dejaAuPanier = usePanierStore.getState().lignes.find((l) => cleLigne(l) === cle)?.quantite ?? 0;
    const finale = ajouter({
      articleId: article.id,
      variationId: variation?.id ?? null,
      nom: article.nom,
      prix: prixEffectif(article),
      image: variation?.image ?? image,
      libelleVariation: variation ? libelleVariation(variation) : "",
      quantite,
      stockMax: stock,
      boutiqueId: article.user_id,
      boutiqueNom: article.vendeur?.name ?? "Boutique",
    });
    setMessage(
      finale < dejaAuPanier + quantite
        ? `Ajouté au panier (quantité limitée au stock disponible : ${finale}).`
        : "Ajouté au panier.",
    );
    return true;
  }

  return (
    <section className="space-y-4">
      {aVariations && (
        <fieldset>
          <legend className="mb-2 text-sm font-semibold text-texte">Choisissez une variante</legend>
          <div className="flex flex-wrap gap-2">
            {article.variations.map((v) => {
              const indispo = v.stock <= 0;
              const choisie = v.id === variationId;
              return (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => choisir(v.id)}
                  disabled={indispo}
                  aria-pressed={choisie}
                  className={`min-h-11 rounded-xl px-4 py-2 text-sm font-medium ring-1 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primaire disabled:cursor-not-allowed disabled:text-texte-secondaire/50 disabled:line-through ${
                    choisie ? "bg-primaire text-white ring-primaire" : "bg-white text-texte ring-bordure hover:ring-primaire"
                  }`}
                >
                  {libelleVariation(v) || "Standard"}
                </button>
              );
            })}
          </div>
        </fieldset>
      )}

      {epuise ? (
        <p className="rounded-xl bg-surface px-4 py-3 text-sm font-medium text-texte-secondaire">
          Cet article est épuisé pour le moment.
        </p>
      ) : (
        <>
          <div className="flex items-center justify-between">
            <SelecteurQuantite
              valeur={quantite}
              max={stock ?? 1}
              onChange={setQuantite}
              desactive={stock === null}
              libelle="Quantité"
            />
            {stock !== null && stock <= 5 && (
              <p className="text-sm font-medium text-erreur">Plus que {stock} en stock</p>
            )}
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Bouton variante="secondaire" onClick={() => ajouterAuPanier()} disabled={!peutAjouter}>
              Ajouter au panier
            </Bouton>
            <Bouton onClick={() => ajouterAuPanier() && router.push("/panier")} disabled={!peutAjouter}>
              Acheter
            </Bouton>
          </div>
          {aVariations && !variation && (
            <p className="text-sm text-texte-secondaire">Choisissez une variante pour continuer.</p>
          )}
        </>
      )}
      <p role="status" aria-live="polite" className="min-h-5 text-sm font-medium text-succes">
        {message}
      </p>
    </section>
  );
}
