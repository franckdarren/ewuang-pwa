import { lireListe, lireNombre, lireObjet, lireTexte } from "@/lib/catalogue/types";
import { normaliser } from "@/lib/statuts";

export interface Notification {
  id: string;
  type: string;
  titre: string;
  message: string;
  lien: string | null;
  lue: boolean;
  creeLe: string;
}

export interface PageNotifications {
  notifications: Notification[];
  page: number;
  totalPages: number;
}

export function lirePageNotifications(v: unknown): PageNotifications {
  const o = lireObjet(v);
  const p = lireObjet(o.pagination);
  return {
    notifications: lireListe(o.notifications)
      .map((n) => {
        const x = lireObjet(n);
        const id = lireTexte(x.id);
        if (!id) return null;
        return {
          id,
          type: lireTexte(x.type) ?? "",
          titre: lireTexte(x.titre) ?? "Notification",
          message: lireTexte(x.message) ?? "",
          lien: lireTexte(x.lien),
          lue: x.is_read === true,
          creeLe: lireTexte(x.created_at) ?? "",
        };
      })
      .filter((n): n is Notification => n !== null),
    page: lireNombre(p.page) || 1,
    totalPages: lireNombre(p.total_pages),
  };
}

const UUID = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i;

/**
 * Écran ouvert au toucher d'une notification — transposition de
 * `navigateFromNotification` (ewuang_core) pour le rôle Client.
 *
 * Le lien est d'abord consulté (les remboursements n'ont pas de type propre et
 * sortent en « Commande ») ; sinon le type décide. Les liens des diffusions
 * désignent des routes d'ewg, absentes ici : on ne les suit pas, on retombe sur
 * l'accueil plutôt que sur une page introuvable.
 */
export function destinationNotification(
  n: Pick<Notification, "type" | "lien">,
  role: "Client" | "Boutique" = "Client",
): string {
  const boutique = role === "Boutique";
  if (n.lien?.startsWith("/remboursements/")) return boutique ? "/boutique/remboursements" : "/remboursements";
  switch (normaliser(n.type)) {
    case "message": {
      const fil = n.lien?.match(UUID)?.[0];
      return fil ? `/messages/${fil}` : "/messages";
    }
    case "commande":
    case "livraison":
      return boutique ? "/boutique/commandes?statut=toutes" : "/commandes";
    case "avis":
      return boutique ? "/boutique" : "/commandes";
    case "stock":
    case "alerte stock":
    case "alerte_stock":
      return boutique ? "/boutique/stocks" : "/notifications";
    case "reclamation":
      return boutique ? "/boutique/reclamations" : "/reclamations";
    case "promotion":
      return "/articles";
    case "diffusion":
      return "/";
    default:
      return "/notifications";
  }
}
