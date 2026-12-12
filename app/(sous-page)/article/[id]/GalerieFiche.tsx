"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode, type UIEvent } from "react";
import { LienAvant, LienRetour } from "@/components/animations/Glissement";
import { Icone } from "@/components/ui/Icone";
import type { Article } from "@/lib/catalogue/types";
import { useEstHydrate } from "@/lib/useEstHydrate";
import { useAuthStore } from "@/stores/authStore";
import { useFavorisStore } from "@/stores/favorisStore";
import { nombreArticles, usePanierStore } from "@/stores/panierStore";

/** Image principale puis images de variation, sans doublon. */
function images(a: Article): string[] {
  return [...new Set([a.image_principale, ...a.variations.map((v) => v.image)].filter((u): u is string => !!u))];
}

/**
 * Galerie de la fiche d'ewg : défilement page par page sur 42 % de l'écran
 * (280 à 420 px), voile sombre en haut sous les boutons ronds blancs (retour,
 * favori, panier), badges promo « 🔥 -x% » et « Made in Gabon » en bas à
 * gauche, points de pagination en bas à droite (`AnimatedContainer` 300 ms).
 */
export function GalerieFiche({ article: a }: { article: Article }) {
  const photos = images(a);
  const [page, setPage] = useState(0);
  const promo = a.is_promotion && a.prix_promotion > 0 && a.prix_promotion < a.prix;
  const reduction = promo ? (a.pourcentage_reduction || 100 - Math.round((a.prix_promotion * 100) / a.prix)) : 0;

  function auDefilement(e: UIEvent<HTMLUListElement>) {
    const el = e.currentTarget;
    setPage(Math.round(el.scrollLeft / el.clientWidth));
  }

  return (
    <section aria-label="Photos de l'article" className="relative h-[clamp(280px,42dvh,420px)] bg-primaire/5">
      {photos.length > 0 ? (
        <ul onScroll={auDefilement} className="flex h-full snap-x snap-mandatory overflow-x-auto scrollbar-none">
          {photos.map((src, i) => (
            <li key={src} className="relative h-full w-full shrink-0 snap-center">
              <Image src={src} alt={i === 0 ? a.nom : `${a.nom}, photo ${i + 1}`} fill sizes="100vw" priority={i === 0} className="object-cover" />
            </li>
          ))}
        </ul>
      ) : (
        <div className="flex h-full items-center justify-center text-primaire/30">
          <Icone nom="image_outlined" taille={48} />
        </div>
      )}

      <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-[calc(env(safe-area-inset-top)+76px)] bg-linear-to-b from-black/30 to-transparent" />

      <div className="absolute inset-x-4 flex items-center" style={{ top: "calc(env(safe-area-inset-top) + 12px)" }}>
        <BoutonRond>
          <LienRetour href="/" aria-label="Retour" className="flex h-full w-full items-center justify-center">
            <Icone nom="arrow_back_ios_new_rounded" taille={20} />
          </LienRetour>
        </BoutonRond>
        <span className="flex-1" />
        <Favori articleId={a.id} />
        <Panier />
      </div>

      <div className="absolute bottom-10 left-4 flex flex-col items-start gap-2">
        {promo && (
          <span className="flex items-center gap-1 rounded-[20px] bg-erreur px-3 py-1.5 text-ewg-md font-bold text-white">
            <Icone nom="local_fire_department" taille={16} />-{reduction}%
          </span>
        )}
        {a.made_in_gabon && (
          <span className="flex items-center gap-1 rounded-[20px] bg-succes px-3 py-1.5 text-ewg-sm font-semibold text-white">
            <Icone nom="flag_rounded" taille={16} />
            Made in Gabon
          </span>
        )}
      </div>

      {photos.length > 1 && (
        <div aria-hidden className="absolute bottom-10 right-4 flex items-center rounded-2xl bg-black/40 px-2.5 py-1.5">
          {photos.map((src, i) => (
            <span
              key={src}
              className={`h-1.5 rounded-lg transition-all duration-300 ${i > 0 ? "ml-1" : ""} ${i === page ? "w-5 bg-white" : "w-1.5 bg-white/50"}`}
            />
          ))}
        </div>
      )}
    </section>
  );
}

/** `_buildCircleButton` : zone 48 px, disque blanc 42 px, ombre 15 %. */
function BoutonRond({ children }: { children: ReactNode }) {
  return (
    <span className="relative ml-2 flex h-12 w-12 items-center justify-center first:ml-0">
      <span className="flex h-10.5 w-10.5 items-center justify-center rounded-full bg-white text-primaire shadow-[0_0_10px_rgb(0_0_0/0.15)]">
        {children}
      </span>
    </span>
  );
}

function Favori({ articleId }: { articleId: string }) {
  const router = useRouter();
  const etat = useAuthStore((s) => s.etat);
  const favori = useFavorisStore((s) => s.ids.has(articleId));
  const basculer = useFavorisStore((s) => s.basculer);
  const charger = useFavorisStore((s) => s.charger);
  useEffect(() => {
    if (etat === "connecte") void charger();
  }, [etat, charger]);
  return (
    <BoutonRond>
      <button
        type="button"
        aria-pressed={favori}
        aria-label={favori ? "Retirer des favoris" : "Ajouter aux favoris"}
        onClick={() => (etat === "connecte" ? void basculer(articleId) : router.push(`/login?suite=/article/${articleId}`))}
        className={`flex h-full w-full items-center justify-center ${favori ? "text-erreur" : "text-primaire"}`}
      >
        <Icone nom={favori ? "favorite" : "favorite_border"} taille={20} />
      </button>
    </BoutonRond>
  );
}

function Panier() {
  const hydrate = useEstHydrate();
  const n = usePanierStore((s) => nombreArticles(s.lignes));
  const total = hydrate ? n : 0;
  return (
    <BoutonRond>
      <LienAvant href="/panier" aria-label={total > 0 ? `Panier, ${total} articles` : "Panier"} className="flex h-full w-full items-center justify-center">
        <Icone nom="shopping_bag_outlined" taille={20} />
      </LienAvant>
      {total > 0 && (
        <span
          key={total}
          aria-hidden
          className="rebond absolute right-0 top-0 flex h-5 min-w-5 items-center justify-center rounded-full border-2 border-white bg-erreur px-1 text-ewg-xs font-bold leading-none text-white"
        >
          {total > 9 ? "9+" : total}
        </span>
      )}
    </BoutonRond>
  );
}
