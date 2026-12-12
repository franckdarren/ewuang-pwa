import { formatFcfa } from "@/lib/format";

type Props = {
  sousTotal: number;
  livraison: number | null;
  nbBoutiques: number;
  fraisMobileMoney: number;
  plafondLivraison: number;
};

/**
 * Récapitulatif — mêmes lignes qu'ewg. `livraison` null : retrait en boutique.
 * Le total débité inclut les frais de l'opérateur, indicatifs.
 */
export function Recapitulatif({ sousTotal, livraison, nbBoutiques, fraisMobileMoney, plafondLivraison }: Props) {
  const total = sousTotal + (livraison ?? 0);
  return (
    <section aria-labelledby="titre-recap" className="rounded-2xl bg-white p-4 ring-1 ring-bordure">
      <h2 id="titre-recap" className="mb-3 font-semibold text-primaire">
        Récapitulatif
      </h2>
      <dl className="space-y-2 text-sm">
        <div className="flex justify-between">
          <dt className="text-texte-secondaire">Articles</dt>
          <dd className="font-medium tabular-nums">{formatFcfa(sousTotal)}</dd>
        </div>
        <div className="flex justify-between">
          <dt className="text-texte-secondaire">
            {livraison === null ? "Retrait en boutique" : `Livraison${nbBoutiques > 1 ? ` (${nbBoutiques} boutiques)` : ""}`}
          </dt>
          <dd className="font-medium tabular-nums">{livraison === null ? "Gratuit" : formatFcfa(livraison)}</dd>
        </div>
        <div className="flex justify-between border-t border-bordure pt-2">
          <dt className="font-semibold">Total de la commande</dt>
          <dd className="font-semibold tabular-nums">{formatFcfa(total)}</dd>
        </div>
        <div className="flex justify-between text-texte-secondaire">
          <dt>Frais Mobile Money (opérateur)</dt>
          <dd className="tabular-nums">+ {formatFcfa(fraisMobileMoney)}</dd>
        </div>
        <div className="flex items-baseline justify-between rounded-xl bg-surface px-3 py-2">
          <dt className="font-semibold text-primaire">Montant débité</dt>
          <dd className="text-lg font-bold tabular-nums text-primaire">{formatFcfa(total + fraisMobileMoney)}</dd>
        </div>
      </dl>
      {livraison !== null && nbBoutiques > 1 && (
        <p className="mt-3 text-xs text-texte-secondaire">
          Le tarif de livraison s&apos;applique par boutique, sans jamais dépasser {formatFcfa(plafondLivraison)}.
        </p>
      )}
    </section>
  );
}
