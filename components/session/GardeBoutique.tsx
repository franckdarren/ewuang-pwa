"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { PageProtegee } from "@/components/session/PageProtegee";
import { useAuthStore } from "@/stores/authStore";

/**
 * Écran réservé aux comptes Boutique (propriétaire ou gérant). L'API vérifie
 * l'accès à chaque appel (`requireBoutiqueAccess`) : ceci n'évite qu'un écran
 * d'erreurs à un client égaré ici.
 */
export function GardeBoutique({ suite, children }: { suite: string; children: ReactNode }) {
  return (
    <PageProtegee suite={suite}>
      <ContenuSiBoutique>{children}</ContenuSiBoutique>
    </PageProtegee>
  );
}

function ContenuSiBoutique({ children }: { children: ReactNode }) {
  const role = useAuthStore((s) => s.profil?.role);
  if (role === "Boutique") return <>{children}</>;
  return (
    <div className="mx-auto max-w-md space-y-3 py-16 text-center">
      <p className="font-semibold text-primaire">Espace réservé aux boutiques</p>
      <p className="text-sm text-texte-secondaire">Votre compte est un compte client.</p>
      <Link href="/" className="inline-block rounded-xl bg-primaire px-5 py-3 font-semibold text-white">
        Retour à l&apos;accueil
      </Link>
    </div>
  );
}
