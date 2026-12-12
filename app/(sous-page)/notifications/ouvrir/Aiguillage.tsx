"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { OverlayChargement } from "@/components/ui/OverlayChargement";
import { destinationNotification } from "@/lib/notifications/types";
import { useAuthStore } from "@/stores/authStore";

/**
 * Pas de redirection ouverte : `destinationNotification` ne renvoie que des
 * chemins internes fixes (ou `/messages/<uuid>`), quel que soit le lien reçu.
 */
export function Aiguillage({ type, lien }: { type: string; lien: string | null }) {
  const router = useRouter();
  const etat = useAuthStore((s) => s.etat);
  const role = useAuthStore((s) => s.profil?.role);

  useEffect(() => {
    if (etat === "inconnu") return;
    if (etat === "deconnecte") {
      router.replace("/login?suite=/notifications");
      return;
    }
    router.replace(destinationNotification({ type, lien }, role === "Boutique" ? "Boutique" : "Client"));
  }, [etat, role, type, lien, router]);

  return <OverlayChargement message="Ouverture…" />;
}
