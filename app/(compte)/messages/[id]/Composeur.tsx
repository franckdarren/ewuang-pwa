"use client";

import { useRef, useState, type FormEvent } from "react";
import { apiFetch, messageErreur } from "@/lib/apiFetch";

/** Miroir de `MAX_LEN` (chat/threads/[id]/messages.ts). */
const MAX_LONGUEUR = 4000;

type Props = { filId: string; onEnvoye: () => Promise<void> };

/**
 * Saisie d'un message (texte et/ou photo), envoyé en multipart comme dans ewg.
 * Les refus du serveur — coordonnées détectées, image trop lourde — sont
 * affichés tels quels.
 */
export function Composeur({ filId, onEnvoye }: Props) {
  const [texte, setTexte] = useState("");
  const [image, setImage] = useState<File | null>(null);
  const [envoi, setEnvoi] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);
  const fichierRef = useRef<HTMLInputElement>(null);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if ((!texte.trim() && !image) || envoi) return;
    setEnvoi(true);
    setErreur(null);
    const corps = new FormData();
    if (texte.trim()) corps.append("contenu", texte.trim());
    if (image) corps.append("image", image);
    try {
      // Pas d'en-tête Content-Type : le navigateur pose la frontière multipart.
      const res = await apiFetch(`/chat/threads/${encodeURIComponent(filId)}/messages`, { method: "POST", body: corps });
      if (!res.ok) {
        setErreur(await messageErreur(res, "Le message n'a pas pu être envoyé."));
        return;
      }
      setTexte("");
      setImage(null);
      if (fichierRef.current) fichierRef.current.value = "";
      await onEnvoye();
    } catch {
      setErreur("Connexion au serveur impossible. Le message n'est pas parti.");
    } finally {
      setEnvoi(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="sticky bottom-0 border-t border-bordure bg-white px-3 pt-2"
      style={{ paddingBottom: "calc(env(safe-area-inset-bottom) + 0.5rem)" }}
    >
      <div className="mx-auto max-w-3xl">
        {erreur && (
          <p role="alert" className="mb-2 rounded-lg bg-erreur/10 px-3 py-2 text-sm text-erreur">
            {erreur}
          </p>
        )}
        {image && (
          <p className="mb-2 flex items-center justify-between gap-2 rounded-lg bg-surface px-3 py-2 text-sm">
            <span className="truncate">📎 {image.name}</span>
            <button type="button" onClick={() => setImage(null)} className="font-semibold text-erreur">
              Retirer
            </button>
          </p>
        )}
        <div className="flex items-end gap-2">
          <label className="flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full text-primaire hover:bg-surface has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-primaire">
            <span className="sr-only">Joindre une photo</span>
            <input
              ref={fichierRef}
              type="file"
              accept="image/*"
              className="sr-only"
              onChange={(e) => setImage(e.target.files?.[0] ?? null)}
            />
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
              <rect x="3" y="5" width="18" height="14" rx="2" />
              <circle cx="9" cy="11" r="2" />
              <path d="M21 17l-5-5-8 8" />
            </svg>
          </label>
          <label htmlFor="message" className="sr-only">
            Votre message
          </label>
          <textarea
            id="message"
            rows={1}
            maxLength={MAX_LONGUEUR}
            value={texte}
            onChange={(e) => setTexte(e.target.value)}
            placeholder="Votre message"
            className="max-h-32 min-h-11 flex-1 resize-none rounded-2xl border border-bordure bg-surface px-4 py-2.5 text-base focus:outline-none focus:ring-2 focus:ring-primaire/40 [field-sizing:content]"
          />
          <button
            type="submit"
            disabled={envoi || (!texte.trim() && !image)}
            aria-label="Envoyer"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-primaire text-white disabled:bg-primaire/40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primaire"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
              <path d="M3 20l18-8L3 4v6l12 2-12 2z" />
            </svg>
          </button>
        </div>
        <p className="mt-1 text-[11px] text-texte-secondaire">
          Pour votre sécurité, les numéros de téléphone et e-mails ne peuvent pas être échangés ici.
        </p>
      </div>
    </form>
  );
}
