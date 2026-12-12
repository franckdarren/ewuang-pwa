"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { LienAvant } from "@/components/animations/Glissement";
import { Icone } from "@/components/ui/Icone";
import { apiFetch } from "@/lib/apiFetch";
import { lireNombre, lireObjet } from "@/lib/catalogue/types";
import { useEstHydrate } from "@/lib/useEstHydrate";
import { useAuthStore } from "@/stores/authStore";
import { nombreArticles, usePanierStore } from "@/stores/panierStore";
import { MenuClient } from "./MenuClient";

/**
 * `ClientTopHeader` d'ewg : barre blanche de 70 px, collante, logo arrondi de
 * 50 px à gauche ; à droite notifications (masquées pour un invité), panier et
 * menu. Pastilles rouges plafonnées à « 9+ ».
 */
export function EnTete() {
  const etat = useAuthStore((s) => s.etat);
  const hydrate = useEstHydrate();
  const articles = usePanierStore((s) => nombreArticles(s.lignes));
  const nonLues = useNonLues(etat === "connecte");

  return (
    <header className="sticky top-0 z-40 bg-white" style={{ paddingTop: "env(safe-area-inset-top)", viewTransitionName: "en-tete" }}>
      <div className="mx-auto flex h-17.5 max-w-3xl items-center gap-1 pl-4 pr-1">
        <Link href="/" aria-label="Ewuang, accueil" className="mr-auto overflow-hidden rounded-[10px]">
          <Image src="/logo1.png" alt="" width={50} height={50} priority className="h-12.5 w-12.5" />
        </Link>
        {etat === "connecte" && (
          <IconeAPastille href="/notifications" icone="notifications_outlined" nombre={nonLues} libelle="Notifications" />
        )}
        <IconeAPastille href="/panier" icone="shopping_cart_outlined" nombre={hydrate ? articles : 0} libelle="Panier" />
        <MenuClient />
      </div>
    </header>
  );
}

function IconeAPastille({ href, icone, nombre, libelle }: { href: string; icone: "notifications_outlined" | "shopping_cart_outlined"; nombre: number; libelle: string }) {
  return (
    <LienAvant
      href={href}
      aria-label={nombre > 0 ? `${libelle}, ${nombre}` : libelle}
      className="relative flex h-12 w-12 items-center justify-center text-primaire"
    >
      <Icone nom={icone} taille={24} />
      {nombre > 0 && (
        <span
          aria-hidden
          className="absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-erreur px-0.75 text-ewg-xs font-bold leading-none text-white"
        >
          {nombre > 9 ? "9+" : nombre}
        </span>
      )}
    </LienAvant>
  );
}

/** Compteur de notifications non lues (`/notifications/count`), relu au retour sur l'appli. */
function useNonLues(actif: boolean): number {
  const [n, setN] = useState(0);
  useEffect(() => {
    if (!actif) return;
    const lire = () =>
      apiFetch("/notifications/count", { cache: "no-store" })
        .then(async (r) => (r.ok ? setN(lireNombre(lireObjet(await r.json()).unread_count)) : undefined))
        .catch(() => undefined);
    void lire();
    const auRetour = () => document.visibilityState === "visible" && void lire();
    document.addEventListener("visibilitychange", auRetour);
    return () => document.removeEventListener("visibilitychange", auRetour);
  }, [actif]);
  return actif ? n : 0;
}
