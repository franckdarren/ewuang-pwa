import type { NomIcone } from "@/components/ui/Icone";

/**
 * Table unique statut → couleur, miroir de `statutVisuel` (ewuang_core,
 * `utils/statuts.dart`) : mêmes familles, mêmes teintes lisibles (AA sur blanc),
 * comparaison insensible aux accents et à la casse.
 */

export function normaliser(s: string): string {
  return s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

/** Classes Tailwind (texte + fond léger) d'une pastille de statut. */
export function classesStatut(statut: string): string {
  switch (normaliser(statut)) {
    case "en attente":
    case "en attente de traitement":
    case "en attente reponse vendeur":
      return "text-[#8a5300] bg-[#8a5300]/10";
    case "en preparation":
      return "text-primaire bg-primaire/10";
    case "prete pour livraison":
    case "prete pour retrait":
      return "text-[#2e7d8c] bg-[#2e7d8c]/10";
    case "en cours":
    case "en cours de livraison":
    case "en traitement":
      return "text-secondaire-fonce bg-secondaire-fonce/10";
    case "colis recupere":
      return "text-[#1f5fa8] bg-[#1f5fa8]/10";
    case "livree":
    case "terminee":
    case "resolue":
    case "validee":
    case "acceptee":
      return "text-succes bg-succes/10";
    case "remboursee":
    case "rembourse":
      return "text-secondaire-fonce bg-secondaire-fonce/10";
    case "reportee":
      return "text-[#6d3a9e] bg-[#6d3a9e]/10";
    case "annulee":
    case "refusee":
    case "rejetee":
    case "echouee":
      return "text-erreur bg-erreur/10";
    default:
      return "text-texte-secondaire bg-surface";
  }
}

/** Pictogramme du statut, miroir de `statutVisuel(...).icone` d'ewg. */
export function iconeStatut(statut: string): NomIcone {
  switch (normaliser(statut)) {
    case "en attente":
    case "en attente de traitement":
    case "en attente reponse vendeur":
      return "schedule_rounded";
    case "en preparation":
      return "inventory_2_outlined";
    case "prete pour livraison":
    case "prete pour retrait":
      return "check_circle_outline_rounded";
    case "en cours":
    case "en cours de livraison":
    case "en traitement":
      return "local_shipping_rounded";
    case "colis recupere":
      return "inventory_2_rounded";
    case "livree":
    case "terminee":
      return "done_all_rounded";
    case "resolue":
      return "task_alt_rounded";
    case "remboursee":
      return "payments_outlined";
    case "annulee":
    case "rejetee":
      return "cancel_rounded";
    case "reportee":
      return "event_repeat_rounded";
    case "retour expediteur":
      return "assignment_return_outlined";
    case "retournee":
      return "assignment_return_rounded";
    default:
      return "info_outline_rounded";
  }
}

/**
 * « Prête pour livraison » ne décrit rien sur une commande que le client vient
 * chercher : affichée « Prête pour retrait » (le statut stocké ne change pas).
 */
export function statutRemise(statut: string, enRetrait: boolean): string {
  return enRetrait && statut === "Prête pour livraison" ? "Prête pour retrait" : statut;
}
