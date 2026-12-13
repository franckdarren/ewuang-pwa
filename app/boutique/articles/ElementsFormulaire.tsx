import type { ReactNode } from "react";
import { Icone, type NomIcone } from "@/components/ui/Icone";

/** `_buildSection` d'ewg : carte blanche arrondie 16, pastille d'icône, titre 16/600, astérisque rouge si obligatoire. */
export function Section({ titre, icone, obligatoire = false, children }: { titre: string; icone: NomIcone; obligatoire?: boolean; children: ReactNode }) {
  return (
    <section className="rounded-2xl bg-white p-5 shadow-[0_4px_10px_rgb(131_203_204/0.1)]">
      <h2 className="mb-4 flex items-center gap-3 text-ewg-lg font-semibold text-primaire">
        <span className="rounded-lg bg-primaire/10 p-2">
          <Icone nom={icone} taille={20} />
        </span>
        <span>
          {titre}
          {obligatoire && <span className="text-erreur"> *</span>}
        </span>
      </h2>
      {children}
    </section>
  );
}

type PropsChamp = {
  id: string;
  libelle: string;
  valeur: string;
  onChange: (v: string) => void;
  obligatoire?: boolean;
  numerique?: boolean;
  multiligne?: boolean;
  maxLength?: number;
  aide?: string;
  erreur?: string | null;
  desactive?: boolean;
};

/** `CustomInput` d'ewg : libellé 14/600 au-dessus, champ blanc arrondi 16, bord turquoise et ombre au focus. */
export function ChampSaisie({ id, libelle, valeur, onChange, obligatoire = false, numerique = false, multiligne = false, maxLength, aide, erreur, desactive = false }: PropsChamp) {
  const classes = `w-full rounded-2xl border bg-white px-4 text-base font-medium text-primaire shadow-[0_2px_6px_rgb(24_51_86/0.05)] outline-none transition-shadow placeholder:text-primaire/40 focus:border-secondaire focus:shadow-[0_4px_12px_rgb(131_203_204/0.15)] disabled:bg-primaire/2 disabled:text-primaire/50 ${
    erreur ? "border-erreur" : "border-primaire/15"
  }`;
  return (
    <div className="my-3">
      <label htmlFor={id} className="mb-2 ml-1 block text-ewg-base font-semibold text-primaire">
        {libelle}
        {obligatoire && <span className="text-erreur"> *</span>}
      </label>
      {multiligne ? (
        <textarea id={id} rows={3} maxLength={maxLength} value={valeur} disabled={desactive} onChange={(e) => onChange(e.target.value)} className={`${classes} resize-none py-4`} />
      ) : (
        <input
          id={id}
          inputMode={numerique ? "numeric" : undefined}
          maxLength={maxLength}
          value={valeur}
          disabled={desactive}
          onChange={(e) => onChange(numerique ? e.target.value.replace(/\D/g, "") : e.target.value)}
          className={`${classes} h-14`}
        />
      )}
      {(erreur || aide || (multiligne && maxLength)) && (
        <p className="mt-1 flex justify-between gap-2 px-1 text-ewg-xs">
          <span className={erreur ? "text-erreur" : "text-texte-secondaire"} role={erreur ? "alert" : undefined}>
            {erreur ?? aide}
          </span>
          {multiligne && maxLength && (
            <span className="shrink-0 text-texte-secondaire">
              {valeur.length}/{maxLength}
            </span>
          )}
        </p>
      )}
    </div>
  );
}

/** `_buildSwitchTile` : carte turquoise pâle, titre et sous-titre, interrupteur. */
export function Interrupteur({ titre, sousTitre, actif, onChange }: { titre: string; sousTitre: string; actif: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-secondaire/20 bg-secondaire/5 p-4">
      <span className="min-w-0 flex-1">
        <span className="block text-ewg-lg font-medium text-primaire">{titre}</span>
        <span className="mt-0.5 block text-ewg-base text-texte-secondaire">{sousTitre}</span>
      </span>
      <input type="checkbox" role="switch" checked={actif} onChange={(e) => onChange(e.target.checked)} className="peer sr-only" />
      <span
        aria-hidden
        className="relative h-8 w-13 shrink-0 rounded-full border-2 border-texte-secondaire/60 bg-surface transition-colors peer-checked:border-primaire peer-checked:bg-primaire peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-primaire after:absolute after:left-1 after:top-1/2 after:h-4 after:w-4 after:-translate-y-1/2 after:rounded-full after:bg-texte-secondaire/60 after:transition-all peer-checked:after:left-6 peer-checked:after:h-6 peer-checked:after:w-6 peer-checked:after:bg-white"
      />
    </label>
  );
}
