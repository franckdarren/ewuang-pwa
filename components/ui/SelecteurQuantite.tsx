"use client";

type Props = {
  valeur: number;
  max: number;
  onChange: (n: number) => void;
  libelle: string;
  desactive?: boolean;
};

/** − n + , boutons de 44 px (cible tactile minimale). */
export function SelecteurQuantite({ valeur, max, onChange, libelle, desactive = false }: Props) {
  const classeBouton =
    "flex h-11 w-11 items-center justify-center rounded-xl text-xl font-semibold text-primaire hover:bg-surface focus-visible:outline-2 focus-visible:outline-primaire disabled:text-texte-secondaire/40";
  return (
    <div role="group" aria-label={libelle} className="inline-flex items-center rounded-xl ring-1 ring-bordure">
      <button
        type="button"
        className={classeBouton}
        onClick={() => onChange(valeur - 1)}
        disabled={desactive || valeur <= 1}
        aria-label="Diminuer la quantité"
      >
        −
      </button>
      <output aria-live="polite" className="w-10 text-center font-semibold tabular-nums">
        {valeur}
      </output>
      <button
        type="button"
        className={classeBouton}
        onClick={() => onChange(valeur + 1)}
        disabled={desactive || valeur >= max}
        aria-label="Augmenter la quantité"
      >
        +
      </button>
    </div>
  );
}
