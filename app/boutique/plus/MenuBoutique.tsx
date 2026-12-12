"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { OverlayChargement } from "@/components/ui/OverlayChargement";
import { useAuthStore } from "@/stores/authStore";

/**
 * Le reste de l'espace Boutique. Messages, notifications et profil sont les
 * écrans communs : l'API résout d'elle-même l'identité de la boutique.
 */
const SECTIONS = [
  {
    titre: "Ma boutique",
    liens: [
      { href: "/boutique/articles", libelle: "Mes articles" },
      { href: "/boutique/statistiques", libelle: "Statistiques" },
      { href: "/boutique/gains", libelle: "Mes gains" },
      { href: "/boutique/avis", libelle: "Avis clients" },
      { href: "/boutique/membres", libelle: "Membres" },
    ],
  },
  {
    titre: "Après-vente",
    liens: [
      { href: "/boutique/reclamations", libelle: "Réclamations" },
      { href: "/boutique/remboursements", libelle: "Remboursements" },
    ],
  },
  {
    titre: "Échanges",
    liens: [
      { href: "/messages", libelle: "Messages" },
      { href: "/notifications", libelle: "Notifications" },
    ],
  },
  {
    titre: "Compte",
    liens: [
      { href: "/profil/modifier", libelle: "Modifier mon profil" },
      { href: "/profil/mot-de-passe", libelle: "Changer de mot de passe" },
      { href: "/", libelle: "Voir le catalogue Ewuang" },
    ],
  },
] as const;

export function MenuBoutique() {
  const router = useRouter();
  const deconnecter = useAuthStore((s) => s.deconnecter);
  const [enCours, setEnCours] = useState(false);

  async function handleDeconnexion() {
    setEnCours(true);
    await deconnecter();
    router.replace("/login");
  }

  return (
    <div className="space-y-5">
      {enCours && <OverlayChargement message="Déconnexion…" />}
      <h1 className="text-xl font-bold text-primaire">Plus</h1>
      {SECTIONS.map((s) => (
        <nav key={s.titre} aria-label={s.titre}>
          <h2 className="mb-2 text-xs font-semibold uppercase tracking-wide text-texte-secondaire">{s.titre}</h2>
          <ul className="divide-y divide-bordure overflow-hidden rounded-2xl bg-white ring-1 ring-bordure">
            {s.liens.map((l) => (
              <li key={l.href}>
                <Link href={l.href} className="flex items-center justify-between px-4 py-3.5 text-sm font-medium hover:bg-surface">
                  {l.libelle}
                  <span aria-hidden className="text-texte-secondaire">
                    ›
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      ))}
      <button
        type="button"
        onClick={handleDeconnexion}
        className="h-12 w-full rounded-xl bg-white font-semibold text-primaire ring-1 ring-primaire"
      >
        Se déconnecter
      </button>
    </div>
  );
}
