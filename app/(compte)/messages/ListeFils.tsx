"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Bouton } from "@/components/ui/Bouton";
import { ListeChargement, ListeErreur, ListeVide } from "@/components/ui/EtatsListe";
import { OverlayChargement } from "@/components/ui/OverlayChargement";
import { apiEnvoyer } from "@/lib/apiFetch";
import { lireFil, lireFils } from "@/lib/chat/types";
import { lireObjet } from "@/lib/catalogue/types";
import { formatJourHeure } from "@/lib/dates";
import { useApi } from "@/lib/useApi";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function ListeFils({ reclamationId }: { reclamationId: string | null }) {
  const router = useRouter();
  const r = useApi("/chat/threads?limit=50", lireFils);
  const [enCours, setEnCours] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);
  const dejaLance = useRef(false);

  /** Ouvre (ou retrouve) le fil avec le service client, éventuellement rattaché à une réclamation. */
  async function contacterSupport(reclamation: string | null) {
    setEnCours(true);
    setErreur(null);
    const res = await apiEnvoyer(
      "/chat/contact-admin",
      "POST",
      reclamation ? { reclamation_id: reclamation } : {},
      "Impossible de joindre le service client pour le moment.",
    );
    if (!res.ok) {
      setEnCours(false);
      return setErreur(res.message);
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

  return (
    <main className="mx-auto w-full max-w-3xl flex-1 space-y-3 px-4 py-4">
      {enCours && <OverlayChargement message="Ouverture de la discussion…" />}
      <Bouton variante="secondaire" onClick={() => contacterSupport(null)} disabled={enCours}>
        Contacter le service client
      </Bouton>
      {erreur && (
        <p role="alert" className="rounded-xl bg-erreur/10 px-4 py-3 text-sm text-erreur">
          {erreur}
        </p>
      )}
      {r.etat === "chargement" && <ListeChargement />}
      {r.etat === "erreur" && <ListeErreur message={r.message} onReessayer={r.recharger} />}
      {r.etat === "ok" && r.donnees.length === 0 && (
        <ListeVide titre="Aucune discussion">Vos échanges avec les boutiques et le service client apparaîtront ici.</ListeVide>
      )}
      {r.etat === "ok" && r.donnees.length > 0 && (
        <ul className="divide-y divide-bordure overflow-hidden rounded-2xl bg-white ring-1 ring-bordure">
          {r.donnees.map((f) => (
            <li key={f.id}>
              <Link href={`/messages/${f.id}`} className="flex items-center gap-3 px-4 py-3 hover:bg-surface">
                <div className="relative flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-full bg-primaire text-white">
                  {f.logo ? (
                    <Image src={f.logo} alt="" fill sizes="44px" className="object-cover" />
                  ) : (
                    <span aria-hidden className="font-semibold">
                      {f.interlocuteur.charAt(0).toUpperCase()}
                    </span>
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <p className={`truncate text-sm ${f.nonLus > 0 ? "font-bold" : "font-semibold"}`}>{f.interlocuteur}</p>
                  {f.apercu && <p className="truncate text-sm text-texte-secondaire">{f.apercu}</p>}
                </div>
                <div className="flex shrink-0 flex-col items-end gap-1">
                  {f.dernierMessage && <span className="text-xs text-texte-secondaire">{formatJourHeure(f.dernierMessage)}</span>}
                  {f.nonLus > 0 && (
                    <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-primaire px-1.5 text-[11px] font-bold text-white">
                      {f.nonLus}
                      <span className="sr-only"> non lus</span>
                    </span>
                  )}
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
