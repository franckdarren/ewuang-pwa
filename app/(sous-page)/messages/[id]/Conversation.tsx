"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { AvatarFil } from "@/components/chat/AvatarFil";
import { EnTeteTache } from "@/components/coquille/EnTeteTache";
import { ListeErreur } from "@/components/ui/EtatsListe";
import { apiFetch, messageErreur } from "@/lib/apiFetch";
import { lireFils, lireMessages, type Fil, type Message } from "@/lib/chat/types";
import { formatHeure } from "@/lib/dates";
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

/**
 * `ChatPage` d'ewg : barre dégradée avec avatar 36, nom et rôle de
 * l'interlocuteur ; bulles primaire (les miennes, coin bas droit cassé) ou
 * blanches (coin bas gauche cassé), heure seule ; composeur blanc en bas.
 */
export function Conversation({ filId }: { filId: string }) {
  const profil = useAuthStore((s) => s.profil);
  // Identité de chat : la boutique effective pour un compte Boutique (gérant),
  // l'utilisateur sinon — même règle que l'API.
  const moi = profil?.boutique_id ?? profil?.id ?? "";
  const [fil, setFil] = useState<Fil | null>(null);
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

  // En-tête : l'interlocuteur, lu dans la liste des fils.
  useEffect(() => {
    apiFetch("/chat/threads?limit=50")
      .then(async (res) => {
        if (!res.ok) return;
        setFil(lireFils(await res.json()).find((f) => f.id === filId) ?? null);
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

  // Descendre au dernier message quand il en arrive un (300 ms easeOut dans ewg).
  const nbMessages = messages?.length ?? 0;
  useEffect(() => {
    finRef.current?.scrollIntoView({ block: "end", behavior: "smooth" });
  }, [nbMessages]);

  const nom = fil?.interlocuteur ?? "Discussion";
  const role = fil?.role ? (fil.role === "Administrateur" ? "Support Ewuang" : fil.role) : undefined;

  return (
    <div className="flex min-h-dvh flex-col">
      <EnTeteTache
        titre={nom}
        sousTitre={role}
        retour="/messages"
        libelleRetour="Retour aux messages"
        avant={<AvatarFil nom={nom} logo={fil?.logo ?? null} taille={36} surFonce />}
      />
      <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col p-3">
        {erreur && messages === null && <ListeErreur message={erreur} onReessayer={() => void rafraichir()} />}
        {messages === null && !erreur && (
          <div className="flex flex-1 items-center justify-center" aria-label="Chargement">
            <span className="h-9 w-9 animate-spin rounded-full border-4 border-primaire border-t-transparent motion-reduce:animate-none" />
          </div>
        )}
        {messages?.length === 0 && (
          <p className="flex flex-1 items-center justify-center p-6 text-center text-ewg-base text-primaire/50">Commencez la conversation</p>
        )}
        <ol className="flex flex-col" aria-live="polite">
          {messages?.map((m) => {
            const mien = m.expediteur === moi;
            return (
              <li key={m.id} className={`my-1 flex ${mien ? "justify-end" : "justify-start"}`}>
                <div
                  className={`flex max-w-[75%] flex-col rounded-2xl px-3 py-2 shadow-[0_2px_8px_rgb(24_51_86/0.08)] ${
                    mien ? "items-end rounded-br-sm bg-primaire text-white" : "items-start rounded-bl-sm bg-white text-primaire"
                  }`}
                >
                  {m.image && (
                    // URL signée d'un bucket privé : hors de l'optimiseur d'images.
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={m.image} alt="Photo envoyée" className="w-full min-w-30 max-w-55 rounded-[10px] object-cover" loading="lazy" />
                  )}
                  {m.contenu && (
                    <p className={`whitespace-pre-wrap wrap-break-word text-ewg-base ${m.image ? "mt-1.5" : ""}`}>{m.contenu}</p>
                  )}
                  <p className={`mt-1 text-ewg-xs ${mien ? "text-white/70" : "text-primaire/40"}`}>{formatHeure(m.creeLe)}</p>
                </div>
              </li>
            );
          })}
        </ol>
        <div ref={finRef} />
      </main>
      <Composeur filId={filId} onEnvoye={rafraichir} />
    </div>
  );
}
