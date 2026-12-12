"use client";

import { useMemo, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { Icone } from "@/components/ui/Icone";
import { afficherToast } from "@/components/ui/Toast";
import { apiFetch, messageErreur } from "@/lib/apiFetch";

/** Miroir de `MAX_LEN` (chat/threads/[id]/messages.ts). */
const MAX_LONGUEUR = 4000;
/** Même plafond que le sélecteur d'ewg. */
const IMAGE_MAX_OCTETS = 10 * 1024 * 1024;

type Props = { filId: string; onEnvoye: () => Promise<void> };

/**
 * `_buildComposer` d'ewg : bande blanche ombrée vers le haut, bouton photo,
 * champ arrondi 20 sur fond primaire 5 %, rond d'envoi primaire. Vignette de
 * la photo choisie au-dessus. Les refus du serveur — coordonnées détectées,
 * image trop lourde — s'affichent en toast, comme la SnackBar d'ewg.
 */
export function Composeur({ filId, onEnvoye }: Props) {
  const [texte, setTexte] = useState("");
  const [image, setImage] = useState<File | null>(null);
  const [envoi, setEnvoi] = useState(false);
  const fichierRef = useRef<HTMLInputElement>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const apercu = useMemo(() => (image ? URL.createObjectURL(image) : null), [image]);

  function choisir(f: File | null) {
    if (f && f.size > IMAGE_MAX_OCTETS) {
      afficherToast("Image trop volumineuse (max 10 Mo).");
      if (fichierRef.current) fichierRef.current.value = "";
      return;
    }
    if (apercu) URL.revokeObjectURL(apercu);
    setImage(f);
  }

  function retirerImage() {
    choisir(null);
    if (fichierRef.current) fichierRef.current.value = "";
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if ((!texte.trim() && !image) || envoi) return;
    setEnvoi(true);
    const corps = new FormData();
    if (texte.trim()) corps.append("contenu", texte.trim());
    if (image) corps.append("image", image);
    try {
      // Pas d'en-tête Content-Type : le navigateur pose la frontière multipart.
      const res = await apiFetch(`/chat/threads/${encodeURIComponent(filId)}/messages`, { method: "POST", body: corps });
      if (!res.ok) {
        afficherToast(await messageErreur(res, "Le message n'a pas pu être envoyé."));
        return;
      }
      setTexte("");
      retirerImage();
      await onEnvoye();
    } catch {
      afficherToast("Connexion au serveur impossible. Le message n'est pas parti.");
    } finally {
      setEnvoi(false);
    }
  }

  // Entrée envoie (TextInputAction.send) ; Maj+Entrée passe à la ligne.
  function handleKeyDown(e: KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      formRef.current?.requestSubmit();
    }
  }

  return (
    <form
      ref={formRef}
      onSubmit={handleSubmit}
      className="sticky bottom-0 bg-white px-3 pt-2 shadow-[0_-2px_10px_rgb(24_51_86/0.08)]"
      style={{ paddingBottom: "calc(env(safe-area-inset-bottom) + 12px)" }}
    >
      <div className="mx-auto max-w-3xl">
        {image && apercu && (
          <div className="mb-2 flex items-center gap-2">
            {/* Aperçu local (blob:), hors de l'optimiseur d'images. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={apercu} alt="" className="h-12 w-12 rounded-lg object-cover" />
            <span className="min-w-0 flex-1 truncate text-ewg-sm text-primaire/60">{image.name}</span>
            <button type="button" onClick={retirerImage} aria-label="Retirer l'image" className="flex h-12 w-12 items-center justify-center rounded-full text-erreur">
              <Icone nom="close_rounded" taille={24} />
            </button>
          </div>
        )}
        <div className="flex items-end gap-2">
          <label
            className={`flex h-12 w-12 shrink-0 cursor-pointer items-center justify-center rounded-full text-primaire hover:bg-primaire/5 has-focus-visible:outline-2 has-focus-visible:outline-primaire ${
              envoi ? "pointer-events-none opacity-40" : ""
            }`}
          >
            <span className="sr-only">Joindre une photo</span>
            <input ref={fichierRef} type="file" accept="image/*" className="sr-only" disabled={envoi} onChange={(e) => choisir(e.target.files?.[0] ?? null)} />
            <Icone nom="add_photo_alternate_outlined" taille={24} />
          </label>
          <label htmlFor="message" className="sr-only">
            Votre message
          </label>
          <textarea
            id="message"
            rows={1}
            maxLength={MAX_LONGUEUR}
            value={texte}
            disabled={envoi}
            enterKeyHint="send"
            onChange={(e) => setTexte(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Écrire un message…"
            className="mb-0.5 max-h-32 min-h-11 flex-1 resize-none rounded-[20px] bg-primaire/5 px-4 py-2.5 text-base text-primaire placeholder:text-primaire/40 focus:outline-none focus:ring-2 focus:ring-primaire/25 field-sizing-content"
          />
          <button
            type="submit"
            disabled={envoi}
            aria-label="Envoyer"
            className="mb-0.5 flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-primaire text-white active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primaire"
          >
            {envoi ? (
              <span className="h-4.5 w-4.5 animate-spin rounded-full border-2 border-white border-t-transparent motion-reduce:animate-none" />
            ) : (
              <Icone nom="send_rounded" taille={20} />
            )}
          </button>
        </div>
      </div>
    </form>
  );
}
