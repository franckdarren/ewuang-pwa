import type { Metadata } from "next";
import { Suspense } from "react";
import { OverlayChargement } from "@/components/ui/OverlayChargement";
import { Aiguillage } from "./Aiguillage";

export const metadata: Metadata = { title: "Notification", robots: { index: false } };

/**
 * Cible du toucher sur une notification push (`sw.js`). Le service worker ne
 * connaît que `type` et `lien` ; l'écran dépend aussi du rôle (client ou
 * boutique), connu seulement une fois la session restaurée — d'où une page
 * client plutôt qu'une redirection serveur.
 */
export default function PageOuvrirNotification(props: PageProps<"/notifications/ouvrir">) {
  return (
    <Suspense fallback={<OverlayChargement message="Ouverture…" />}>
      <Contenu searchParams={props.searchParams} />
    </Suspense>
  );
}

async function Contenu({ searchParams }: { searchParams: PageProps<"/notifications/ouvrir">["searchParams"] }) {
  const sp = await searchParams;
  const premier = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";
  return <Aiguillage type={premier(sp.type).slice(0, 50)} lien={premier(sp.lien).slice(0, 255) || null} />;
}
