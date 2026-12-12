import type { ReactNode } from "react";
import { Icone } from "@/components/ui/Icone";
import { formatFcfa } from "@/lib/format";

type Props = {
  plafondLivraison: number;
  delaiRetraitHeures: number;
  sousTotal: number;
  /** null : retrait en boutique. */
  livraison: number | null;
  ville: string | null;
  nbBoutiques: number;
  fraisMobileMoney: number;
  pourcentageFrais: number;
};

/**
 * `_recapitulatifContenu` d'ewg : encart turquoise 6 %, bord 25 %, arrondi 12 ;
 * sous-total, livraison (ou retrait), total, frais de transaction, montant
 * débité mis en avant, puis les notes explicatives.
 */
export function Recapitulatif({ sousTotal, livraison, ville, nbBoutiques, fraisMobileMoney, pourcentageFrais, plafondLivraison, delaiRetraitHeures }: Props) {
  const total = sousTotal + (livraison ?? 0);
  const plusieurs = nbBoutiques > 1;
  const libelleRemise =
    livraison === null
      ? plusieurs
        ? `Retrait en boutique (${nbBoutiques} boutiques)`
        : "Retrait en boutique"
      : plusieurs
        ? `Livraison (${ville}, ${nbBoutiques} boutiques)`
        : `Livraison (${ville})`;

  return (
    <section className="rounded-xl border border-secondaire/25 bg-secondaire/6 px-3.5 py-3" aria-labelledby="titre-recap">
      <h2 id="titre-recap" className="flex items-center gap-1.5 text-ewg-md font-bold text-primaire">
        <Icone nom="receipt_long_outlined" taille={16} />
        Récapitulatif
      </h2>
      <dl className="mt-2">
        <Ligne libelle="Sous-total" valeur={formatFcfa(sousTotal)} />
        <Ligne libelle={libelleRemise} valeur={livraison === null || livraison === 0 ? "Gratuit" : formatFcfa(livraison)} />
        <div className="my-2 h-px bg-primaire/12" />
        <Ligne libelle="Total commande" valeur={formatFcfa(total)} total />
        <div className="h-1" />
        <Ligne libelle={`Frais de transaction (${pourcentageFrais} %)`} valeur={`+ ${formatFcfa(fraisMobileMoney)}`} />
        <Ligne libelle="Débité de votre compte" valeur={formatFcfa(total + fraisMobileMoney)} total enAvant />
      </dl>
      <Note>
        Les frais de transaction sont prélevés par votre opérateur mobile money lors du paiement. Ewuang n&apos;encaisse que le total
        de la commande.
      </Note>
      {livraison !== null && plusieurs && (
        <Note>La livraison est comptée une fois par boutique, sans jamais dépasser {formatFcfa(plafondLivraison)} au total.</Note>
      )}
      {livraison === null && (
        <Note>
          Aucun frais de livraison : vous récupérez vous-même votre commande, sous {delaiRetraitHeures} h après réception de votre code
          de retrait.
        </Note>
      )}
    </section>
  );
}

function Ligne({ libelle, valeur, total = false, enAvant = false }: { libelle: string; valeur: string; total?: boolean; enAvant?: boolean }) {
  return (
    <div className="flex items-baseline justify-between gap-3 py-0.75">
      <dt className={`text-primaire ${total ? "text-ewg-base font-bold" : "text-ewg-md font-medium"}`}>{libelle}</dt>
      <dd className={`font-bold tabular-nums ${enAvant ? "text-ewg-lg text-secondaire" : total ? "text-ewg-base text-primaire" : "text-ewg-md text-primaire"}`}>
        {valeur}
      </dd>
    </div>
  );
}

function Note({ children }: { children: ReactNode }) {
  return (
    <p className="mt-2 flex items-start gap-1.5 text-ewg-xs leading-[1.35] text-primaire/60">
      <Icone nom="info_outline_rounded" taille={13} className="mt-px shrink-0 text-primaire/50" />
      {children}
    </p>
  );
}
