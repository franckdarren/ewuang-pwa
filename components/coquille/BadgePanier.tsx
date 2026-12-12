"use client";

import Link from "next/link";
import { useEstHydrate } from "@/lib/useEstHydrate";
import { nombreArticles, usePanierStore } from "@/stores/panierStore";

/** Icône panier + compteur. Le compteur n'apparaît qu'après hydratation (panier lu depuis l'appareil). */
export function BadgePanier() {
  const hydrate = useEstHydrate();
  const n = usePanierStore((s) => nombreArticles(s.lignes));
  const visible = hydrate && n > 0;

  return (
    <Link
      href="/panier"
      aria-label={visible ? `Panier, ${n} article${n > 1 ? "s" : ""}` : "Panier"}
      className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-full hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-white"
    >
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
        <path d="M3 4h2l2.4 11.2a1 1 0 001 .8h9.2a1 1 0 001-.8L20 8H6.2" />
        <circle cx="9" cy="20" r="1.4" />
        <circle cx="17" cy="20" r="1.4" />
      </svg>
      {visible && (
        <span className="absolute -right-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-tertiaire px-1 text-[11px] font-bold text-primaire">
          {n > 99 ? "99+" : n}
        </span>
      )}
    </Link>
  );
}
