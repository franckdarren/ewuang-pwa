"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Bouton } from "@/components/ui/Bouton";
import { ActivationNotifications } from "@/components/push/ActivationNotifications";
import { OverlayChargement } from "@/components/ui/OverlayChargement";
import { LIENS_LEGAUX } from "@/lib/config";
import { useAuthStore } from "@/stores/authStore";

const MENU = [
  { href: "/commandes", libelle: "Mes commandes" },
  { href: "/messages", libelle: "Messages" },
  { href: "/notifications", libelle: "Notifications" },
  { href: "/favoris", libelle: "Mes favoris" },
  { href: "/reclamations", libelle: "Mes réclamations" },
  { href: "/remboursements", libelle: "Mes remboursements" },
] as const;

/** Profil : identité, accès aux écrans du compte, paramètres, documents légaux. */
export function ContenuProfil() {
  const router = useRouter();
  const etat = useAuthStore((s) => s.etat);
  const profil = useAuthStore((s) => s.profil);
  const deconnecter = useAuthStore((s) => s.deconnecter);
  const [enCours, setEnCours] = useState(false);

  if (etat === "inconnu") {
    return <div className="h-32 animate-pulse rounded-2xl bg-surface" aria-busy="true" />;
  }

  if (etat === "deconnecte" || !profil) {
    return (
      <section className="space-y-4 rounded-2xl bg-surface p-6 text-center">
        <h1 className="text-xl font-bold text-primaire">Bienvenue sur Ewuang</h1>
        <p className="text-sm text-texte-secondaire">Connectez-vous pour commander et suivre vos achats.</p>
        <Link href="/login?suite=/profil" className="block rounded-xl bg-primaire px-5 py-3 font-semibold text-white">
          Se connecter
        </Link>
        <Link href="/inscription" className="block font-semibold text-primaire hover:underline">
          Créer un compte
        </Link>
      </section>
    );
  }

  async function handleDeconnexion() {
    setEnCours(true);
    await deconnecter();
    router.replace("/");
  }

  const initiale = (profil.name ?? profil.email ?? "?").trim().charAt(0).toUpperCase();

  return (
    <div className="space-y-6">
      {enCours && <OverlayChargement message="Déconnexion…" />}
      <header className="flex items-center gap-4">
        <div className="flex h-16 w-16 items-center justify-center rounded-full bg-primaire text-2xl font-bold text-white" aria-hidden>
          {initiale}
        </div>
        <div className="min-w-0">
          <h1 className="truncate text-xl font-bold text-primaire">{profil.name ?? "Mon compte"}</h1>
          {profil.email && <p className="truncate text-sm text-texte-secondaire">{profil.email}</p>}
          <p className="mt-1 inline-block rounded-full bg-secondaire/25 px-2 py-0.5 text-xs font-semibold text-primaire">
            {profil.role === "Boutique" ? "Boutique" : "Client"}
          </p>
        </div>
      </header>

      <ActivationNotifications />

      {profil.role === "Boutique" && (
        <Link href="/boutique" className="flex items-center justify-between rounded-2xl bg-primaire p-4 font-semibold text-white">
          Ouvrir l&apos;espace boutique
          <span aria-hidden>›</span>
        </Link>
      )}

      <nav aria-label="Mon compte" className="divide-y divide-bordure overflow-hidden rounded-2xl ring-1 ring-bordure">
        {MENU.map((m) => (
          <Link key={m.href} href={m.href} className="flex items-center justify-between px-4 py-3.5 text-sm font-medium hover:bg-surface">
            {m.libelle}
            <span aria-hidden className="text-texte-secondaire">
              ›
            </span>
          </Link>
        ))}
      </nav>

      <nav aria-label="Paramètres" className="divide-y divide-bordure overflow-hidden rounded-2xl ring-1 ring-bordure">
        <Link href="/profil/modifier" className="flex justify-between px-4 py-3.5 text-sm hover:bg-surface">
          Modifier mon profil <span aria-hidden>›</span>
        </Link>
        <Link href="/profil/mot-de-passe" className="flex justify-between px-4 py-3.5 text-sm hover:bg-surface">
          Changer de mot de passe <span aria-hidden>›</span>
        </Link>
      </nav>

      <nav aria-label="Documents légaux" className="divide-y divide-bordure rounded-2xl ring-1 ring-bordure">
        <a href={LIENS_LEGAUX.conditions} target="_blank" rel="noopener noreferrer" className="flex justify-between px-4 py-3.5 text-sm hover:bg-surface">
          Conditions générales <span aria-hidden>↗</span>
        </a>
        <a href={LIENS_LEGAUX.confidentialite} target="_blank" rel="noopener noreferrer" className="flex justify-between px-4 py-3.5 text-sm hover:bg-surface">
          Politique de confidentialité <span aria-hidden>↗</span>
        </a>
      </nav>

      <Bouton variante="secondaire" onClick={handleDeconnexion} disabled={enCours}>
        Se déconnecter
      </Bouton>
      <Link href="/profil/supprimer" className="block text-center text-sm text-erreur hover:underline">
        Supprimer mon compte
      </Link>
    </div>
  );
}
