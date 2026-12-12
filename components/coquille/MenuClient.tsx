"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Icone, type NomIcone } from "@/components/ui/Icone";
import { LIENS_LEGAUX } from "@/lib/config";
import { useAuthStore } from "@/stores/authStore";
import { useFavorisStore } from "@/stores/favorisStore";

/**
 * `ClientMenuButton` d'ewg : trois points verticaux, menu blanc arrondi 12,
 * élévation 4, décalé de 8 px. Mêmes entrées, mêmes séparateurs, mêmes
 * couleurs (connexion en turquoise foncé, déconnexion en rouge).
 */
type Entree = { icone: NomIcone; titre: string; action: () => void; couleur?: string };

export function MenuClient() {
  const router = useRouter();
  const etat = useAuthStore((s) => s.etat);
  const deconnecter = useAuthStore((s) => s.deconnecter);
  const [ouvert, setOuvert] = useState(false);
  const racine = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!ouvert) return;
    const fermer = (e: PointerEvent) => {
      if (!racine.current?.contains(e.target as Node)) setOuvert(false);
    };
    const echap = (e: KeyboardEvent) => e.key === "Escape" && setOuvert(false);
    document.addEventListener("pointerdown", fermer);
    document.addEventListener("keydown", echap);
    return () => {
      document.removeEventListener("pointerdown", fermer);
      document.removeEventListener("keydown", echap);
    };
  }, [ouvert]);

  const aller = (href: string) => () => {
    setOuvert(false);
    router.push(href, { transitionTypes: ["nav-avant"] });
  };

  const groupes: Entree[][] = [
    [
      { icone: "chat_bubble_outline_rounded", titre: "Messages", action: aller("/messages") },
      { icone: "favorite_outline_rounded", titre: "Mes favoris", action: aller("/favoris") },
      { icone: "receipt_long_rounded", titre: "Mes commandes", action: aller("/commandes") },
      { icone: "support_agent_rounded", titre: "Réclamations", action: aller("/reclamations") },
    ],
    [
      {
        icone: "privacy_tip_outlined",
        titre: "Confidentialité",
        action: () => {
          setOuvert(false);
          window.open(LIENS_LEGAUX.confidentialite, "_blank", "noopener,noreferrer");
        },
      },
    ],
    [
      etat === "connecte"
        ? {
            icone: "logout_rounded",
            titre: "Déconnexion",
            couleur: "text-erreur",
            action: async () => {
              setOuvert(false);
              useFavorisStore.getState().vider();
              await deconnecter();
              router.replace("/");
            },
          }
        : { icone: "login_rounded", titre: "Se connecter", couleur: "text-secondaire-fonce", action: aller("/login") },
    ],
  ];

  return (
    <div ref={racine} className="relative">
      <button
        type="button"
        aria-label="Plus d'options"
        aria-expanded={ouvert}
        aria-haspopup="menu"
        onClick={() => setOuvert((o) => !o)}
        className="flex h-12 w-12 items-center justify-center rounded-full text-primaire hover:bg-primaire/5"
      >
        <Icone nom="more_vert_rounded" taille={24} />
      </button>
      {ouvert && (
        <div role="menu" className="fondu-phase absolute right-1 top-[calc(100%+8px)] z-50 min-w-52 overflow-hidden rounded-xl bg-white py-2 shadow-[0_4px_12px_rgb(0_0_0/0.15)]">
          {groupes.map((g, i) => (
            <div key={i} className={i > 0 ? "mt-2 border-t border-bordure pt-2" : ""}>
              {g.map((e) => (
                <button
                  key={e.titre}
                  type="button"
                  role="menuitem"
                  onClick={e.action}
                  className={`flex h-12 w-full items-center gap-3 px-4 text-left text-ewg-base font-medium hover:bg-primaire/5 ${e.couleur ?? "text-primaire"}`}
                >
                  <Icone nom={e.icone} taille={20} />
                  {e.titre}
                </button>
              ))}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
