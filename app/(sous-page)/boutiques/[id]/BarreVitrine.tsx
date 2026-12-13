"use client";

import { useEffect, useState } from "react";
import { LienRetour } from "@/components/animations/Glissement";
import { Icone } from "@/components/ui/Icone";

/**
 * Barre réduite du `SliverAppBar` d'ewg : une fois l'en-tête sorti de l'écran,
 * une barre primaire épinglée reprend la flèche et le nom de la boutique.
 */
export function BarreVitrine({ nom, retour }: { nom: string; retour: string }) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const entete = document.getElementById("entete-vitrine");
    if (!entete) return;
    // 56 px de barre : elle apparaît quand il ne reste de l'en-tête que sa hauteur.
    const obs = new IntersectionObserver(([e]) => setVisible(!e.isIntersecting), { rootMargin: "-56px 0px 0px 0px" });
    obs.observe(entete);
    return () => obs.disconnect();
  }, []);

  return (
    <div
      aria-hidden={!visible}
      className={`fixed inset-x-0 top-0 z-40 bg-primaire text-white transition-opacity duration-200 ${visible ? "opacity-100" : "pointer-events-none opacity-0"}`}
      style={{ paddingTop: "env(safe-area-inset-top)" }}
    >
      <div className="mx-auto flex h-14 max-w-3xl items-center px-1">
        <LienRetour href={retour} aria-label="Retour" tabIndex={visible ? 0 : -1} className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full hover:bg-white/10">
          <Icone nom="arrow_back_ios_new_rounded" taille={20} />
        </LienRetour>
        <p className="min-w-0 flex-1 truncate pr-12 text-center text-ewg-lg font-bold">{nom}</p>
      </div>
    </div>
  );
}
