"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Bouton } from "@/components/ui/Bouton";
import { OverlayChargement } from "@/components/ui/OverlayChargement";
import { apiFetch } from "@/lib/apiFetch";
import { useAuthStore } from "@/stores/authStore";

export function AccueilProvisoire() {
  const router = useRouter();
  const etat = useAuthStore((s) => s.etat);
  const profil = useAuthStore((s) => s.profil);
  const deconnecter = useAuthStore((s) => s.deconnecter);
  const [nonLues, setNonLues] = useState<number | null>(null);
  const [enCours, setEnCours] = useState(false);

  useEffect(() => {
    if (etat === "deconnecte") router.replace("/login");
  }, [etat, router]);

  // Appel authentifié réel à l'API : valide CORS + Bearer + rafraîchissement.
  useEffect(() => {
    if (etat !== "connecte") return;
    const controleur = new AbortController();
    apiFetch("/notifications/count", { signal: controleur.signal })
      .then(async (res) => {
        if (!res.ok) return;
        const corps = (await res.json()) as Record<string, unknown>;
        const n = corps.unread_count;
        setNonLues(typeof n === "number" ? n : 0);
      })
      .catch(() => undefined);
    return () => controleur.abort();
  }, [etat]);

  if (etat !== "connecte" || !profil) {
    return <OverlayChargement message="Chargement…" />;
  }

  async function handleDeconnexion() {
    setEnCours(true);
    await deconnecter();
    router.replace("/login");
  }

  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-6 px-4 py-8">
      {enCours && <OverlayChargement message="Déconnexion…" />}
      <header>
        <p className="text-sm text-texte-secondaire">{profil.role === "Boutique" ? "Espace boutique" : "Bienvenue"}</p>
        <h1 className="text-2xl font-bold text-primaire">{profil.name ?? "Bonjour"}</h1>
      </header>
      <section className="rounded-2xl bg-surface p-5">
        <p className="text-sm text-texte">
          Le catalogue, le panier et le paiement arrivent dans la prochaine version de l&apos;application.
        </p>
        {nonLues !== null && (
          <p className="mt-3 text-sm text-texte-secondaire">
            Notifications non lues : <strong className="text-texte">{nonLues}</strong>
          </p>
        )}
      </section>
      <Bouton variante="secondaire" onClick={handleDeconnexion} disabled={enCours}>
        Se déconnecter
      </Bouton>
    </main>
  );
}
