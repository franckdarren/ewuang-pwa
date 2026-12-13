"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { LienAvant } from "@/components/animations/Glissement";
import { Icone } from "@/components/ui/Icone";
import { imageArticle } from "@/lib/catalogue/images";
import type { Article } from "@/lib/catalogue/types";
import { formatNombre } from "@/lib/format";
import { ajouterUneUnite } from "@/lib/panier/ajouter";
import { useAuthStore } from "@/stores/authStore";
import { useFavorisStore } from "@/stores/favorisStore";
import { FeuilleVariantes } from "./FeuilleVariantes";

type Props = {
  article: Article;
  /** Badge « Nouveau » (section Nouveautés). */
  nouveau?: boolean;
  prioritaire?: boolean;
  /** Faux quand la source ne renvoie pas le stock (favoris) : pas de « Rupture » à tort. */
  stockConnu?: boolean;
};

/**
 * `ProductCardUnified` d'ewg, à l'identique : carte blanche arrondie 16, photo
 * avec dégradé bas, badges « Nouveau » / « −x % », drapeau 🇬🇦, cœur favori,
 * nom 12 gras, boutique, prix (barré en promo), « Rupture de stock », bouton
 * « Ajouter » (feuille de variantes s'il y en a plusieurs).
 * Hauteur fixe de 276 px, comme `kCardMainAxisExtent`.
 */
export function CarteProduit({ article: a, nouveau = false, prioritaire = false, stockConnu = true }: Props) {
  const router = useRouter();
  const [feuille, setFeuille] = useState(false);
  const image = imageArticle(a);
  const promo = a.is_promotion && a.prix_promotion > 0 && a.prix_promotion < a.prix;
  const reduction = promo ? 100 - Math.round((a.prix_promotion * 100) / a.prix) : 0;
  const rupture = stockConnu && a.stock <= 0 && a.variations.every((v) => v.stock <= 0);

  function ajouter() {
    if (a.variations.length > 1) setFeuille(true);
    else ajouterUneUnite(a, a.variations[0] ?? null);
  }

  return (
    <article className="relative flex h-69 flex-col overflow-hidden rounded-2xl bg-white shadow-carte">
      {/* Photo : lien doublon masqué aux lecteurs d'écran (le lien texte porte le libellé). */}
      <div className="relative min-h-0 flex-1 bg-primaire/4">
        <LienAvant href={`/article/${a.id}`} tabIndex={-1} aria-hidden className="absolute inset-0">
          {image ? (
            <Image src={image} alt="" fill sizes="(min-width: 768px) 25vw, 50vw" priority={prioritaire} className="object-cover" />
          ) : (
            <span className="flex h-full items-center justify-center text-primaire/25">
              <Icone nom="image_not_supported_outlined" taille={32} />
            </span>
          )}
          <span aria-hidden className="absolute inset-x-0 bottom-0 h-10 bg-linear-to-t from-black/25 to-transparent" />
          {nouveau && <Badge texte="Nouveau" couleur="bg-secondaire-fonce" className="left-2 top-2" />}
          {promo && <Badge texte={`-${reduction}%`} couleur="bg-erreur" className="right-2 top-2" />}
          {a.made_in_gabon && (
            <span aria-hidden className="absolute bottom-2 left-2 text-base leading-none">
              🇬🇦
            </span>
          )}
        </LienAvant>
        <BoutonFavori articleId={a.id} onConnexion={() => router.push(`/login?suite=/article/${a.id}`)} />
      </div>
      <LienAvant href={`/article/${a.id}`} aria-label={libelleAccessible(a, promo, reduction, nouveau)}>
        <div className="px-2.5 pt-2">
          <h3 className="truncate text-ewg-sm font-bold leading-[1.3] text-primaire">{a.nom}</h3>
          {a.vendeur && (
            <p className="mt-0.5 flex items-center gap-0.75 text-ewg-xs font-medium text-secondaire-fonce">
              <Icone nom="store_rounded" taille={10} className="shrink-0" />
              {/* `min-w-0` : un élément flex ne rétrécit pas sous la largeur de son texte, l'ellipse ne s'afficherait jamais. */}
              <span className="min-w-0 truncate">{a.vendeur.name}</span>
            </p>
          )}
          <p className="mt-1 flex items-baseline gap-1.25">
            <span className="prix-carte text-primaire">{formatNombre(promo ? a.prix_promotion : a.prix)} FCFA</span>
            {promo && <span className="prix-barre truncate text-primaire/35">{formatNombre(a.prix)} FCFA</span>}
          </p>
        </div>
      </LienAvant>

      {/* Sans stock connu (favoris), pas d'ajout direct : il refuserait à tort. */}
      {stockConnu && (
      <div className="px-2.5 pb-2">
        {rupture && <p className="text-ewg-xs font-semibold text-erreur">Rupture de stock</p>}
        <button
          type="button"
          onClick={ajouter}
          disabled={rupture}
          className="mt-1.5 flex h-9 w-full items-center justify-center gap-1 rounded-lg bg-primaire text-ewg-xs font-bold text-white transition-transform active:scale-[0.97] disabled:bg-primaire/30"
        >
          <Icone nom="add_shopping_cart_rounded" taille={13} />
          Ajouter
        </button>
      </div>
      )}

      {a.variations.length > 1 && <FeuilleVariantes article={a} ouverte={feuille} onFermer={() => setFeuille(false)} />}
    </article>
  );
}

function Badge({ texte, couleur, className }: { texte: string; couleur: string; className: string }) {
  return (
    <span aria-hidden className={`absolute rounded-lg px-1.5 py-0.75 text-ewg-xs font-bold leading-none text-white ${couleur} ${className}`}>
      {texte}
    </span>
  );
}

/** Cœur 30 px au coin bas droit de la photo, zone de toucher 44 px. */
function BoutonFavori({ articleId, onConnexion }: { articleId: string; onConnexion: () => void }) {
  const etat = useAuthStore((s) => s.etat);
  const favori = useFavorisStore((s) => s.ids.has(articleId));
  const charger = useFavorisStore((s) => s.charger);
  const basculer = useFavorisStore((s) => s.basculer);

  useEffect(() => {
    if (etat === "connecte") void charger();
  }, [etat, charger]);

  return (
    <button
      type="button"
      onClick={() => {
        if (etat !== "connecte") return onConnexion();
        navigator.vibrate?.(10);
        void basculer(articleId);
      }}
      aria-pressed={favori}
      aria-label={favori ? "Retirer des favoris" : "Ajouter aux favoris"}
      className="absolute bottom-0 right-0 flex h-11 w-11 items-center justify-center"
    >
      <span className="flex h-7.5 w-7.5 items-center justify-center rounded-full bg-white/95 shadow-[0_0_4px_rgb(0_0_0/0.1)]">
        <Icone nom={favori ? "favorite" : "favorite_border"} taille={16} className={favori ? "text-erreur" : "text-primaire/40"} />
      </span>
    </button>
  );
}

function libelleAccessible(a: Article, promo: boolean, reduction: number, nouveau: boolean): string {
  const parties = [a.nom];
  if (nouveau) parties.push("nouveauté");
  if (promo) parties.push(`en promotion, ${reduction} pour cent de réduction, ${a.prix_promotion} francs CFA au lieu de ${a.prix}`);
  else parties.push(`${a.prix} francs CFA`);
  if (a.vendeur) parties.push(`vendu par ${a.vendeur.name}`);
  return parties.join(", ");
}
