"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { EntreeCarte } from "@/components/animations/EntreeCarte";
import { AvatarFil } from "@/components/chat/AvatarFil";
import { Icone } from "@/components/ui/Icone";
import { ListeChargement, ListeErreur } from "@/components/ui/EtatsListe";
import { OverlayChargement } from "@/components/ui/OverlayChargement";
import { afficherToast } from "@/components/ui/Toast";
import { apiEnvoyer } from "@/lib/apiFetch";
import { lireFil, lireFils, type Fil } from "@/lib/chat/types";
import { lireObjet } from "@/lib/catalogue/types";
import { useApi } from "@/lib/useApi";
import { useAuthStore } from "@/stores/authStore";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** « 12/12 14:05 », à l'heure du Gabon (`dd/MM HH:mm` d'ewg). */
const DATE_FIL = new Intl.DateTimeFormat("fr-FR", {
  timeZone: "Africa/Libreville",
  day: "2-digit",
  month: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
});

function dateFil(iso: string | null): string {
  if (!iso) return "";
  const d = new Date(/[zZ]|[+-]\d\d:?\d\d$/.test(iso) ? iso : `${iso}Z`);
  return Number.isNaN(d.getTime()) ? "" : DATE_FIL.format(d);
}

/**
 * `ConversationListPage` d'ewg : cartes blanches arrondies 14 (teinte
 * turquoise si non lu), avatar 48, nom, étiquette « Support », aperçu, date et
 * compteur ; bouton flottant « Support ».
 */
export function ListeFils({ reclamationId }: { reclamationId: string | null }) {
  const router = useRouter();
  const role = useAuthStore((s) => s.profil?.role);
  const r = useApi("/chat/threads?limit=50", lireFils);
  const [enCours, setEnCours] = useState(false);
  const dejaLance = useRef(false);

  /** Ouvre (ou retrouve) le fil avec le service client, éventuellement rattaché à une réclamation. */
  async function contacterSupport(reclamation: string | null) {
    setEnCours(true);
    const res = await apiEnvoyer(
      "/chat/contact-admin",
      "POST",
      reclamation ? { reclamation_id: reclamation } : {},
      "Impossible de joindre le service client pour le moment.",
    );
    if (!res.ok) {
      setEnCours(false);
      afficherToast(res.message);
      return;
    }
    const fil = lireFil(lireObjet(res.donnees).thread);
    if (fil) router.replace(`/messages/${fil.id}`);
    else setEnCours(false);
  }

  // Arrivée depuis une réclamation : on ouvre directement le fil associé.
  useEffect(() => {
    if (dejaLance.current || !reclamationId || !UUID.test(reclamationId)) return;
    dejaLance.current = true;
    void contacterSupport(reclamationId);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- une seule fois, à l'arrivée
  }, [reclamationId]);

  const vide = r.etat === "ok" && r.donnees.length === 0;

  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-4 pt-4" style={{ paddingBottom: "calc(env(safe-area-inset-bottom) + 6rem)" }}>
      {enCours && <OverlayChargement message="Ouverture de la discussion…" />}
      {r.etat === "chargement" && <ListeChargement />}
      {r.etat === "erreur" && <ListeErreur message={r.message} onReessayer={r.recharger} />}
      {vide && (
        <div className="fondu-phase flex flex-col items-center px-8 py-8 text-center">
          <span className="flex h-22 w-22 items-center justify-center rounded-full bg-secondaire/8 text-secondaire/70">
            <Icone nom="chat_outlined" taille={40} />
          </span>
          <p className="mt-5 text-ewg-lg font-bold text-primaire">Aucune conversation</p>
          <p className="mt-2 text-ewg-base leading-normal text-texte-secondaire">
            {role === "Boutique"
              ? "Vos échanges avec vos clients apparaîtront ici."
              : "Vos échanges avec les boutiques et le support apparaîtront ici."}
          </p>
          <button
            type="button"
            onClick={() => contacterSupport(null)}
            className="mt-7 rounded-[14px] bg-primaire px-6 py-3.5 text-ewg-base font-semibold text-white"
          >
            Contacter le support
          </button>
        </div>
      )}
      {r.etat === "ok" && r.donnees.length > 0 && (
        <ul className="fondu-phase space-y-2">
          {r.donnees.map((f, i) => (
            <li key={f.id}>
              <EntreeCarte rang={i}>
                <CarteFil fil={f} />
              </EntreeCarte>
            </li>
          ))}
        </ul>
      )}

      {!vide && (
        <button
          type="button"
          onClick={() => contacterSupport(null)}
          disabled={enCours}
          className="fixed right-4 z-30 flex h-14 items-center gap-3 rounded-2xl bg-primaire pl-4 pr-5 text-ewg-base font-semibold text-white shadow-[0_3px_8px_rgb(0_0_0/0.2)] active:scale-[0.97]"
          style={{ bottom: "calc(env(safe-area-inset-bottom) + 16px)" }}
        >
          <Icone nom="support_agent_outlined" taille={24} />
          Support
        </button>
      )}
    </main>
  );
}

/** `_buildThreadTile`. */
function CarteFil({ fil: f }: { fil: Fil }) {
  const nonLu = f.nonLus > 0;
  return (
    <Link
      href={`/messages/${f.id}`}
      className={`flex items-center gap-3 rounded-[14px] p-3.5 shadow-[0_3px_10px_rgb(24_51_86/0.06)] active:bg-primaire/3 ${
        nonLu ? "border border-secondaire/20 bg-[#f9fcfc]" : "bg-white"
      }`}
    >
      <AvatarFil nom={f.interlocuteur} logo={f.logo} taille={48} />
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-1.5">
          <span className={`truncate text-ewg-lg text-primaire ${nonLu ? "font-bold" : "font-semibold"}`}>{f.interlocuteur}</span>
          {f.role === "Administrateur" && (
            <span className="shrink-0 rounded-md bg-secondaire/12 px-1.5 py-0.75 text-ewg-xs font-bold text-secondaire-fonce">Support</span>
          )}
        </span>
        <span className={`mt-1 block truncate text-ewg-md font-medium ${nonLu ? "text-primaire/80" : "text-primaire/50"}`}>
          {f.apercu ?? "Nouvelle discussion"}
        </span>
      </span>
      <span className="flex shrink-0 flex-col items-end">
        <span className="text-ewg-xs text-primaire/40">{dateFil(f.dernierMessage)}</span>
        {nonLu && (
          <span className="mt-1.5 rounded-md bg-secondaire px-1.5 py-0.75 text-ewg-xs font-bold text-primaire">
            {f.nonLus}
            <span className="sr-only"> non lus</span>
          </span>
        )}
      </span>
    </Link>
  );
}
