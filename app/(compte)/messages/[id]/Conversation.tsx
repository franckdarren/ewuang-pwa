"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { EnTeteTache } from "@/components/coquille/EnTeteTache";
import { ListeErreur } from "@/components/ui/EtatsListe";
import { apiFetch, messageErreur } from "@/lib/apiFetch";
import { lireFils, lireMessages, type Message } from "@/lib/chat/types";
import { formatJourHeure } from "@/lib/dates";
import { useAuthStore } from "@/stores/authStore";
import { Composeur } from "./Composeur";

/**
 * Relecture périodique plutôt que Realtime : pas de SDK Supabase ni de clé anon
 * dans la PWA. Uniquement quand l'onglet est visible — un téléphone en poche
 * n'interroge pas l'API.
 */
const INTERVALLE_MS = 4000;
const PAR_PAGE = 100;

type Lecture = { ok: true; messages: Message[] } | { ok: false; message: string };

/** Les messages les plus récents du fil. L'API trie du plus ancien au plus récent : on lit la dernière page. */
async function lireDiscussion(filId: string): Promise<Lecture> {
  try {
    const chemin = `/chat/threads/${encodeURIComponent(filId)}/messages?limit=${PAR_PAGE}`;
    let res = await apiFetch(`${chemin}&page=1`, { cache: "no-store" });
    if (!res.ok) return { ok: false, message: await messageErreur(res, "Impossible de charger la discussion.") };
    let page = lireMessages(await res.json());
    if (page.totalPages > 1) {
      res = await apiFetch(`${chemin}&page=${page.totalPages}`, { cache: "no-store" });
      if (res.ok) page = lireMessages(await res.json());
    }
    return { ok: true, messages: page.messages };
  } catch {
    return { ok: false, message: "Connexion au serveur impossible." };
  }
}

export function Conversation({ filId }: { filId: string }) {
  const profil = useAuthStore((s) => s.profil);
  // Identité de chat : la boutique effective pour un compte Boutique (gérant),
  // l'utilisateur sinon — même règle que l'API.
  const moi = profil?.boutique_id ?? profil?.id ?? "";
  const [titre, setTitre] = useState("Discussion");
  const [messages, setMessages] = useState<Message[] | null>(null);
  const [erreur, setErreur] = useState<string | null>(null);
  const finRef = useRef<HTMLDivElement>(null);
  const dernierIdRef = useRef<string | null>(null);

  const appliquer = useCallback(
    (l: Lecture) => {
      if (!l.ok) return setErreur(l.message);
      setErreur(null);
      setMessages(l.messages);
      const dernier = l.messages.at(-1)?.id ?? null;
      if (dernier !== dernierIdRef.current) {
        dernierIdRef.current = dernier;
        void apiFetch(`/chat/threads/${encodeURIComponent(filId)}/read`, { method: "POST" });
      }
    },
    [filId],
  );

  const rafraichir = useCallback(() => lireDiscussion(filId).then(appliquer), [filId, appliquer]);

  // Titre : l'interlocuteur, lu dans la liste des fils.
  useEffect(() => {
    apiFetch("/chat/threads?limit=50")
      .then(async (res) => {
        if (!res.ok) return;
        const fil = lireFils(await res.json()).find((f) => f.id === filId);
        if (fil) setTitre(fil.interlocuteur);
      })
      .catch(() => undefined);
  }, [filId]);

  useEffect(() => {
    let actif = true;
    const lire = () => {
      if (document.visibilityState !== "visible") return;
      void lireDiscussion(filId).then((l) => actif && appliquer(l));
    };
    lire();
    const minuteur = setInterval(lire, INTERVALLE_MS);
    document.addEventListener("visibilitychange", lire);
    return () => {
      actif = false;
      clearInterval(minuteur);
      document.removeEventListener("visibilitychange", lire);
    };
  }, [filId, appliquer]);

  // Descendre au dernier message quand il en arrive un.
  const nbMessages = messages?.length ?? 0;
  useEffect(() => {
    finRef.current?.scrollIntoView({ block: "end" });
  }, [nbMessages]);

  return (
    <>
      <EnTeteTache titre={titre} retour="/messages" libelleRetour="Retour aux messages" />
      <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col px-3 py-3">
        {erreur && messages === null && <ListeErreur message={erreur} onReessayer={() => void rafraichir()} />}
        {messages === null && !erreur && <p className="py-10 text-center text-sm text-texte-secondaire">Chargement…</p>}
        {messages?.length === 0 && (
          <p className="py-10 text-center text-sm text-texte-secondaire">Aucun message. Écrivez le premier.</p>
        )}
        <ol className="flex flex-col gap-2" aria-live="polite">
          {messages?.map((m) => {
            const mien = m.expediteur === moi;
            return (
              <li key={m.id} className={`flex ${mien ? "justify-end" : "justify-start"}`}>
                <div
                  className={`max-w-[80%] rounded-2xl px-3.5 py-2 text-sm shadow-sm ${
                    mien ? "rounded-br-md bg-primaire text-white" : "rounded-bl-md bg-white text-texte ring-1 ring-bordure"
                  }`}
                >
                  {m.image && (
                    // URL signée d'un bucket privé : hors de l'optimiseur d'images.
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={m.image} alt="Photo envoyée" className="mb-1 max-h-72 rounded-lg" loading="lazy" />
                  )}
                  {m.contenu && <p className="whitespace-pre-wrap wrap-break-word">{m.contenu}</p>}
                  <p className={`mt-1 text-right text-[10px] ${mien ? "text-white/70" : "text-texte-secondaire"}`}>
                    {formatJourHeure(m.creeLe)}
                  </p>
                </div>
              </li>
            );
          })}
        </ol>
        <div ref={finRef} />
      </main>
      <Composeur filId={filId} onEnvoye={rafraichir} />
    </>
  );
}
