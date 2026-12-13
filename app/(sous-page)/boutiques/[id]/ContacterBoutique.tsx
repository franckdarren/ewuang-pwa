"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { FeuilleBas } from "@/components/ui/FeuilleBas";
import { Icone } from "@/components/ui/Icone";
import { afficherToast } from "@/components/ui/Toast";
import { apiEnvoyer } from "@/lib/apiFetch";
import { lireFil } from "@/lib/chat/types";
import { lireObjet } from "@/lib/catalogue/types";
import { useAuthStore } from "@/stores/authStore";

/**
 * `ContacterBoutiqueButton` d'ewg : ouvre (ou retrouve) la discussion avec la
 * boutique (`POST /chat/threads`). Un visiteur non connecté voit d'abord la
 * feuille « Connexion requise ».
 */
export function ContacterBoutique({ boutiqueId }: { boutiqueId: string }) {
  const router = useRouter();
  const chemin = usePathname();
  const etat = useAuthStore((s) => s.etat);
  const [ouverture, setOuverture] = useState(false);
  const [connexion, setConnexion] = useState(false);

  async function contacter() {
    if (ouverture) return;
    if (etat !== "connecte") return setConnexion(true);
    setOuverture(true);
    const res = await apiEnvoyer("/chat/threads", "POST", { target_user_id: boutiqueId }, "Impossible de contacter cette boutique pour le moment.");
    const fil = res.ok ? lireFil(lireObjet(res.donnees).thread) : null;
    if (fil) return router.push(`/messages/${fil.id}`);
    setOuverture(false);
    afficherToast(res.ok ? "Impossible d'ouvrir la discussion." : res.message);
  }

  const suite = encodeURIComponent(chemin);

  return (
    <>
      <button
        type="button"
        onClick={() => void contacter()}
        disabled={ouverture}
        className="mb-4 flex w-full items-center justify-center gap-2 rounded-[14px] bg-primaire px-4 py-3.5 text-ewg-base font-semibold text-white active:scale-[0.98]"
      >
        {ouverture ? (
          <span className="h-4.5 w-4.5 animate-spin rounded-full border-2 border-white border-t-transparent motion-reduce:animate-none" />
        ) : (
          <Icone nom="chat_bubble_outline_rounded" taille={18} />
        )}
        {ouverture ? "Ouverture…" : "Contacter la boutique"}
      </button>

      <FeuilleBas ouverte={connexion} onFermer={() => setConnexion(false)} titre="Connexion requise">
        <div className="flex flex-col items-center pb-2 text-center">
          <span className="mt-2 rounded-full bg-secondaire/10 p-4 text-secondaire">
            <Icone nom="lock_outline_rounded" taille={32} />
          </span>
          <p className="mt-4 text-ewg-base leading-[1.4] text-primaire/65">Pour contacter cette boutique, créez un compte ou connectez-vous.</p>
          <Link href="/inscription" className="mt-6 flex h-13 w-full items-center justify-center rounded-[14px] bg-primaire texte-bouton text-white">
            Créer un compte
          </Link>
          <Link href={`/login?suite=${suite}`} className="mt-2.5 flex h-13 w-full items-center justify-center rounded-[14px] border border-primaire/25 text-ewg-lg font-semibold text-primaire">
            J&apos;ai déjà un compte
          </Link>
          <button type="button" onClick={() => setConnexion(false)} className="mt-1.5 min-h-11 text-ewg-base text-primaire/50">
            Annuler
          </button>
        </div>
      </FeuilleBas>
    </>
  );
}
