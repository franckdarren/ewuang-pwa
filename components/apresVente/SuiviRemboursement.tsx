import { Icone, type NomIcone } from "@/components/ui/Icone";
import { STATUT_ANNULABLE, type Remboursement } from "@/lib/apresVente/types";
import { formatJourHeure } from "@/lib/dates";
import { formatFcfa } from "@/lib/format";

/**
 * Visuel et suivi d'une demande de remboursement, communs à l'écran du client
 * (`MesRemboursementsPage`) et à celui de la boutique
 * (`RemboursementVendeurPage`) — `remboursement_ui.dart` dans ewg.
 */

export const ARBITRAGE = "En attente arbitrage admin";
export const TRAITEMENT = "En traitement par l'admin";
export const REMBOURSEE = "Remboursée";
export const REJETEE = "Rejetée";

/** `remboursementStatutColor` / `Label` / `Icone` d'ewg (remboursement_ui.dart). */
const STATUTS: Record<string, { classes: string; libelle: string; icone: NomIcone }> = {
  [STATUT_ANNULABLE]: { classes: "text-attention bg-attention/12", libelle: "Attente vendeur", icone: "storefront_outlined" },
  [ARBITRAGE]: { classes: "text-[#c2410c] bg-[#c2410c]/12", libelle: "À arbitrer", icone: "balance_rounded" },
  [TRAITEMENT]: { classes: "text-primaire bg-primaire/12", libelle: "En traitement", icone: "gavel_rounded" },
  [REMBOURSEE]: { classes: "text-succes bg-succes/12", libelle: REMBOURSEE, icone: "payments_outlined" },
  [REJETEE]: { classes: "text-erreur bg-erreur/12", libelle: REJETEE, icone: "cancel_outlined" },
  Annulée: { classes: "text-texte-tertiaire bg-texte-tertiaire/12", libelle: "Annulée", icone: "do_not_disturb_on_outlined" },
};
const STATUT_DEFAUT = { classes: "text-texte-secondaire bg-surface", libelle: "", icone: "info_outline_rounded" as NomIcone };
export const visuel = (s: string) => STATUTS[s] ?? { ...STATUT_DEFAUT, libelle: s };

const estPartiel = (r: Remboursement) => r.montantAccorde !== null && r.montantAccorde < r.montant;

type Bloc = { icone: NomIcone; titre: string; texte?: string | null; classes?: string; date?: string };

/** `RemboursementTimeline` : un bloc par étape franchie, pastille d'icône teintée. */
export function Chronologie({ remboursement: rb }: { remboursement: Remboursement }) {
  const blocs: Bloc[] = [{ icone: "person_outline", titre: "Demande du client", texte: rb.motif, date: formatJourHeure(rb.creeLe) }];

  if (rb.decisionVendeur) {
    const acceptee = rb.decisionVendeur === "Acceptée";
    const refusee = rb.decisionVendeur === "Refusée";
    blocs.push({
      icone: acceptee ? "check_circle_outline" : refusee ? "cancel_outlined" : "schedule",
      titre: `Réponse du vendeur : ${rb.decisionVendeur}`,
      texte: rb.motifVendeur,
      classes: acceptee ? "text-succes bg-succes/10" : refusee ? "text-erreur bg-erreur/10" : undefined,
    });
  } else if (rb.statut === STATUT_ANNULABLE) {
    blocs.push({
      icone: "schedule_rounded",
      titre: "En attente de la réponse du vendeur",
      texte: rb.echeanceVendeur
        ? `Il a jusqu'au ${formatJourHeure(rb.echeanceVendeur)} pour répondre. Passé ce délai, la demande part en arbitrage.`
        : "Sans réponse de sa part, la demande partira en arbitrage.",
      classes: "text-attention bg-attention/10",
    });
  }

  if (rb.conclusion) blocs.push({ icone: "gavel_outlined", titre: "Conclusion de l'administration", texte: rb.conclusion });

  if (rb.statut === REMBOURSEE) {
    const accorde = rb.montantAccorde ?? rb.montant;
    blocs.push({
      icone: "payments_outlined",
      titre: estPartiel(rb) ? "Remboursement partiel validé" : "Remboursement validé",
      texte: estPartiel(rb)
        ? `Le versement de ${formatFcfa(accorde)} sur les ${formatFcfa(rb.montant)} demandés vous parviendra sous peu.`
        : `Le versement de ${formatFcfa(accorde)} vous parviendra sous peu.`,
      classes: "text-succes bg-succes/10",
      date: formatJourHeure(rb.rembourseLe ?? rb.misAJour),
    });
  } else if (rb.statut === REJETEE) {
    blocs.push({ icone: "cancel_outlined", titre: "Demande rejetée", classes: "text-erreur bg-erreur/10", date: formatJourHeure(rb.misAJour) });
  } else if (rb.statut === ARBITRAGE || rb.statut === TRAITEMENT) {
    blocs.push({ icone: "balance_rounded", titre: "Arbitrage de l'équipe en cours", texte: "La décision finale revient à l'administration Ewuang." });
  }

  return (
    <ol>
      {blocs.map((b) => {
        const classes = b.classes ?? "text-primaire bg-primaire/10";
        return (
          <li key={b.titre} className="mb-3.5 flex items-start gap-3">
            <span className={`shrink-0 rounded-[10px] p-2 ${classes}`}>
              <Icone nom={b.icone} taille={18} />
            </span>
            <span className="min-w-0 flex-1">
              <span className={`block text-ewg-md font-bold ${classes.split(" ")[0]}`}>{b.titre}</span>
              {b.texte && <span className="mt-0.5 block whitespace-pre-line text-ewg-md leading-[1.4] text-texte-secondaire">{b.texte}</span>}
              {b.date && <span className="mt-1 block text-ewg-xs text-texte-tertiaire">{b.date}</span>}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
