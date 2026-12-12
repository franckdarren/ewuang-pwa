import type { ReactNode } from "react";
import { Icone, type NomIcone } from "@/components/ui/Icone";

/**
 * Pièces communes à `ReclamationCreatePage` et `RemboursementCreatePage`
 * d'ewg : bandeau d'explication turquoise, commande fixée ou à choisir,
 * champs gris clair arrondis 12 à icône turquoise (bord turquoise au focus).
 */

export type ColisChoix = { id: string; numero: string; statut: string };

export const CLASSES_CHAMP =
  "w-full rounded-xl border border-gray-200 bg-[#f9fafb] py-3.5 pl-12 pr-4 text-ewg-base text-primaire placeholder:text-texte-secondaire/60 focus:border-secondaire focus:outline-none focus:ring-[0.5px] focus:ring-secondaire group-data-erreur:border-erreur";

/** `_buildHeader`. */
export function BandeauExplication({ icone, children }: { icone: NomIcone; children: ReactNode }) {
  return (
    <div className="flex items-center gap-3 rounded-[14px] border border-secondaire/20 bg-secondaire/8 p-4">
      <span className="rounded-xl bg-secondaire/15 p-2.5 text-primaire">
        <Icone nom={icone} taille={22} />
      </span>
      <p className="text-ewg-md leading-[1.4] text-primaire">{children}</p>
    </div>
  );
}

/** Libellé 13/600 au-dessus, icône turquoise dans le champ, message d'erreur dessous. */
export function ChampForm({ id, libelle, icone, erreur, children }: { id: string; libelle: string; icone: NomIcone; erreur: string | null; children: ReactNode }) {
  return (
    <div>
      <label htmlFor={id} className="mb-2 block text-ewg-md font-semibold text-primaire">
        {libelle}
      </label>
      <div className="group relative" data-erreur={erreur ? "" : undefined}>
        <Icone nom={icone} taille={20} className="pointer-events-none absolute left-4 top-3.75 z-10 text-secondaire" />
        {children}
      </div>
      {erreur && (
        <p role="alert" className="mt-1.5 pl-4 text-ewg-sm text-erreur">
          {erreur}
        </p>
      )}
    </div>
  );
}

type PropsCommande = {
  fixe: { id: string; numero: string } | null;
  colis: ColisChoix[];
  valeur: string;
  onChoisir: (id: string) => void;
  erreur: string | null;
};

/** `_selecteurCommande` : carte grise si la commande vient du colis, liste déroulante sinon. */
export function ChoixCommande({ fixe, colis, valeur, onChoisir, erreur }: PropsCommande) {
  if (fixe) {
    return (
      <div className="flex items-center gap-3 rounded-xl border border-gray-200 bg-[#f9fafb] p-4">
        <Icone nom="receipt_long_outlined" taille={20} className="text-secondaire" />
        <div>
          <p className="text-ewg-xs font-medium text-texte-secondaire/70">Commande</p>
          <p className="mt-0.5 text-ewg-base font-semibold text-primaire">{fixe.numero ? `#${fixe.numero}` : fixe.id}</p>
        </div>
      </div>
    );
  }
  return (
    <ChampForm id="commande" libelle="Commande concernée" icone="receipt_long_outlined" erreur={erreur}>
      <select
        id="commande"
        value={valeur}
        onChange={(e) => onChoisir(e.target.value)}
        className={`${CLASSES_CHAMP} appearance-none pr-10 ${valeur ? "" : "text-texte-secondaire/60"}`}
      >
        <option value="">Sélectionner une commande</option>
        {colis.map((c) => (
          <option key={c.id} value={c.id}>
            #{c.numero} — {c.statut}
          </option>
        ))}
      </select>
      <Icone nom="expand_more_rounded" taille={22} className="pointer-events-none absolute right-3 top-3.5 text-primaire/60" />
    </ChampForm>
  );
}

/** Bouton d'envoi pleine largeur, 52 px, arrondi 14. */
export function BoutonEnvoi({ enCours, children }: { enCours: boolean; children: ReactNode }) {
  return (
    <button
      type="submit"
      disabled={enCours}
      className="mt-6 flex h-13 w-full items-center justify-center gap-2 rounded-[14px] bg-primaire text-ewg-lg font-bold text-white disabled:bg-primaire/50 active:scale-[0.98]"
    >
      <Icone nom="send_rounded" taille={22} />
      {enCours ? "Envoi..." : children}
    </button>
  );
}
