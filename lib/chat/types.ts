import { lireListe, lireNombre, lireObjet, lireTexte } from "@/lib/catalogue/types";

/** Messagerie (`/chat/*`). Les envois passent toujours par l'API, qui filtre les coordonnées. */

export interface Fil {
  id: string;
  interlocuteur: string;
  logo: string | null;
  role: string | null;
  apercu: string | null;
  dernierMessage: string | null;
  nonLus: number;
}

export interface Message {
  id: string;
  expediteur: string;
  contenu: string | null;
  /** URL signée, valable un temps limité. */
  image: string | null;
  creeLe: string;
}

export interface PageMessages {
  messages: Message[];
  totalPages: number;
}

export function lireFil(v: unknown): Fil | null {
  const o = lireObjet(v);
  const id = lireTexte(o.id);
  if (!id) return null;
  const i = lireObjet(o.interlocuteur);
  const role = lireTexte(i.role);
  return {
    id,
    interlocuteur: role === "Administrateur" ? "Service client Ewuang" : (lireTexte(i.name) ?? "Discussion"),
    logo: lireTexte(i.url_logo),
    role,
    apercu: lireTexte(o.last_message_preview),
    dernierMessage: lireTexte(o.last_message_at),
    nonLus: lireNombre(o.unread),
  };
}

export function lireFils(v: unknown): Fil[] {
  return lireListe(lireObjet(v).threads)
    .map(lireFil)
    .filter((f): f is Fil => f !== null);
}

export function lireMessages(v: unknown): PageMessages {
  const o = lireObjet(v);
  return {
    messages: lireListe(o.messages)
      .map((m) => {
        const x = lireObjet(m);
        const id = lireTexte(x.id);
        if (!id) return null;
        return {
          id,
          expediteur: lireTexte(x.sender_id) ?? "",
          contenu: lireTexte(x.contenu),
          image: lireTexte(x.image_url),
          creeLe: lireTexte(x.created_at) ?? "",
        };
      })
      .filter((m): m is Message => m !== null),
    totalPages: lireNombre(lireObjet(o.pagination).total_pages),
  };
}
