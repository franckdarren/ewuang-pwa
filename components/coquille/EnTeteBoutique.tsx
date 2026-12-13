"use client";

import { usePathname } from "next/navigation";
import { useState } from "react";
import { LienAvant, LienRetour } from "@/components/animations/Glissement";
import { Icone } from "@/components/ui/Icone";
import { afficherToast } from "@/components/ui/Toast";
import { SITE_URL } from "@/lib/config";
import { useNonLues } from "@/lib/notifications/useNonLues";
import { useAuthStore } from "@/stores/authStore";
import { ONGLETS_PRINCIPAUX_BOUTIQUE } from "./ongletsBoutique";
import { TiroirBoutique } from "./TiroirBoutique";

/** `_getPageTitle` de `BoutiqueHomePage`, sur les routes de la PWA. */
function titre(p: string): string {
  if (p === "/boutique/articles/nouveau") return "Créer un article";
  if (p.startsWith("/boutique/articles/")) return "Modifier l'article";
  if (p.startsWith("/boutique/commandes")) return "Mes commandes";
  if (p === "/boutique/articles") return "Ma boutique";
  if (p.startsWith("/boutique/stocks")) return "Gestion des stocks";
  if (p.startsWith("/boutique/statistiques")) return "Statistiques";
  if (p.startsWith("/boutique/reclamations")) return "Réclamations";
  if (p.startsWith("/boutique/remboursements")) return "Demandes de remboursement";
  if (p.startsWith("/boutique/avis")) return "Avis & commentaires";
  if (p.startsWith("/boutique/gains")) return "Mes gains";
  if (p.startsWith("/boutique/membres")) return "Mes gérants";
  return "Ewuang";
}

/** Où mène la flèche d'une sous-page. */
function parent(p: string): string {
  return p.startsWith("/boutique/articles/") ? "/boutique/articles" : "/boutique";
}

/**
 * Barre d'application de `BoutiqueHomePage` d'ewg : dégradé primaire →
 * primaire 90 % → turquoise 10 %, titre 20/700 blanc ; menu (tiroir) sur les
 * onglets, flèche de retour sur les sous-pages ; partage de la boutique sur
 * « Ma boutique » ; cloche avec pastille des non-lues.
 */
export function EnTeteBoutique() {
  const chemin = usePathname();
  const etat = useAuthStore((s) => s.etat);
  const slug = useAuthStore((s) => s.profil?.slug);
  const nonLues = useNonLues(etat === "connecte");
  const [tiroir, setTiroir] = useState(false);
  const sousPage = !ONGLETS_PRINCIPAUX_BOUTIQUE.includes(chemin);

  async function partager() {
    const url = `${SITE_URL}/b/${slug}`;
    const texte = `Découvrez ma boutique sur Ewuang : ${url}`;
    try {
      if (navigator.share) return await navigator.share({ text: texte });
      await navigator.clipboard.writeText(texte);
      afficherToast("Lien de la boutique copié");
    } catch (e) {
      // Partage annulé par l'utilisateur : rien à dire.
      if (e instanceof DOMException && e.name === "AbortError") return;
      afficherToast("Impossible de partager le lien pour le moment.");
    }
  }

  return (
    <>
      <header
        className="sticky top-0 z-40 bg-primaire text-white"
        style={{
          paddingTop: "env(safe-area-inset-top)",
          backgroundImage: "linear-gradient(to bottom right, #183356, rgb(24 51 86 / 0.9), rgb(131 203 204 / 0.1))",
          viewTransitionName: "en-tete",
        }}
      >
        <div className="mx-auto flex h-14 max-w-3xl items-center gap-1 px-1">
          {sousPage ? (
            <LienRetour href={parent(chemin)} aria-label="Retour" className="flex h-12 w-12 items-center justify-center rounded-full hover:bg-white/10">
              <Icone nom="arrow_back_rounded" taille={24} />
            </LienRetour>
          ) : (
            <button
              type="button"
              onClick={() => setTiroir(true)}
              aria-label="Ouvrir le menu"
              aria-expanded={tiroir}
              className="flex h-12 w-12 items-center justify-center rounded-full hover:bg-white/10"
            >
              <Icone nom="menu" taille={24} />
            </button>
          )}
          <h1 className="titre-page min-w-0 flex-1 truncate pl-1">{titre(chemin)}</h1>
          {chemin === "/boutique/articles" && slug && (
            <button type="button" onClick={() => void partager()} aria-label="Partager ma boutique" className="flex h-12 w-12 items-center justify-center rounded-full hover:bg-white/10">
              <Icone nom="share_outlined" taille={24} />
            </button>
          )}
          <LienAvant
            href="/notifications"
            aria-label={nonLues > 0 ? `Notifications, ${nonLues} non lues` : "Notifications"}
            className="relative flex h-12 w-12 items-center justify-center rounded-full hover:bg-white/10"
          >
            <Icone nom="notifications_outlined" taille={24} />
            {nonLues > 0 && (
              <span key={nonLues} className="rebond absolute right-1.5 top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-erreur px-1 text-ewg-xs font-bold leading-none text-white">
                {nonLues > 99 ? "99+" : nonLues}
              </span>
            )}
          </LienAvant>
        </div>
      </header>
      <TiroirBoutique ouvert={tiroir} onFermer={() => setTiroir(false)} />
    </>
  );
}
