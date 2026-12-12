"use client";

import { useId, useState, type InputHTMLAttributes, type ReactNode } from "react";
import { Icone, type NomIcone } from "@/components/ui/Icone";

/**
 * Les trois habillages de champ d'ewg :
 * - `theme` (défaut, `inputDecorationTheme`) : fond #F7F8FA, arrondi 14, bord primaire 10 % ;
 * - `auth` (connexion / inscription) : fond #F9FAFB, arrondi 16, bord gris 1,2 px ;
 * - `commande` (formulaire de commande) : fond blanc, arrondi 12, bord primaire 15 %, icône turquoise.
 * Au focus : bord turquoise 2 px dans les trois cas.
 */
export type Apparence = "theme" | "auth" | "commande";

type Props = Omit<InputHTMLAttributes<HTMLInputElement>, "id"> & {
  libelle: string;
  erreur?: string | null;
  aide?: ReactNode;
  /** Icône de préfixe, comme `prefixIcon` dans les formulaires d'ewg. */
  icone?: NomIcone;
  apparence?: Apparence;
};

const HABILLAGES: Record<Apparence, { champ: string; bord: string; icone: string }> = {
  theme: { champ: "rounded-[14px] bg-[#f7f8fa]", bord: "border border-primaire/10", icone: "text-texte-tertiaire" },
  auth: { champ: "rounded-2xl bg-[#f9fafb]", bord: "border-[1.2px] border-gray-300", icone: "text-texte-tertiaire" },
  commande: { champ: "rounded-xl bg-white", bord: "border border-primaire/15", icone: "text-secondaire" },
};

/**
 * Champ des formulaires d'ewg (`login_form.dart` / `signup_form.dart`) :
 * libellé dans le champ qui remonte sur la bordure au focus (étiquette
 * flottante Material), indication (`placeholder`) visible seulement au focus,
 * arrondi 16, fond #F9FAFB, bord gris 1,2 px → turquoise 2 px au focus, icône
 * de préfixe grise → turquoise.
 *
 * Texte à 16 px dans le champ : en dessous, Safari iOS zoome au focus (ewg
 * affiche 14 ; c'est le seul écart, imposé par le navigateur).
 */
export function Champ({ libelle, erreur, aide, icone, apparence = "theme", className = "", placeholder, ...rest }: Props) {
  const id = useId();
  return (
    <div className={className}>
      <Cadre id={id} libelle={libelle} icone={icone} erreur={!!erreur} apparence={apparence}>
        <input
          id={id}
          placeholder={placeholder ?? " "}
          aria-invalid={erreur ? true : undefined}
          aria-describedby={erreur || aide ? `${id}-message` : undefined}
          className={classesInput(!!icone, !!erreur, apparence)}
          {...rest}
        />
      </Cadre>
      <Message id={id} erreur={erreur} aide={aide} />
    </div>
  );
}

/** Mot de passe : même champ, cadenas, œil afficher / masquer (toujours présent). */
export function ChampMotDePasse({ libelle, erreur, aide, className = "", placeholder, icone = "lock_outline_rounded", apparence = "theme", ...rest }: Omit<Props, "type">) {
  const id = useId();
  const [visible, setVisible] = useState(false);
  return (
    <div className={className}>
      <Cadre id={id} libelle={libelle} icone={icone} erreur={!!erreur} apparence={apparence}>
        <input
          id={id}
          type={visible ? "text" : "password"}
          placeholder={placeholder ?? " "}
          aria-invalid={erreur ? true : undefined}
          aria-describedby={erreur || aide ? `${id}-message` : undefined}
          className={`${classesInput(true, !!erreur, apparence)} pr-12`}
          {...rest}
        />
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          aria-label={visible ? "Masquer le mot de passe" : "Afficher le mot de passe"}
          aria-pressed={visible}
          className="absolute inset-y-0 right-1 flex w-11 items-center justify-center text-texte-secondaire"
        >
          <Icone nom={visible ? "visibility_off_rounded" : "visibility_rounded"} taille={20} />
        </button>
      </Cadre>
      <Message id={id} erreur={erreur} aide={aide} />
    </div>
  );
}

function classesInput(avecIcone: boolean, enErreur: boolean, apparence: Apparence): string {
  const h = HABILLAGES[apparence];
  return [
    "peer h-14 w-full pr-4 text-base font-medium text-primaire outline-none transition-colors",
    h.champ,
    avecIcone ? "pl-12" : "pl-4",
    enErreur ? "border-[1.2px] border-erreur" : `${h.bord} focus:border-2 focus:border-secondaire`,
    // L'indication n'apparaît qu'une fois le libellé remonté.
    "placeholder:text-transparent focus:placeholder:text-texte-tertiaire placeholder:font-normal",
  ].join(" ");
}

function Cadre({ id, libelle, icone, erreur, apparence, children }: { id: string; libelle: string; icone?: NomIcone; erreur: boolean; apparence: Apparence; children: ReactNode }) {
  return (
    <div className="relative">
      {children}
      {icone && (
        <span
          className={`pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 transition-colors ${
            erreur ? "text-erreur" : `${HABILLAGES[apparence].icone} peer-focus:text-secondaire`
          }`}
        >
          <Icone nom={icone} taille={20} />
        </span>
      )}
      <label
        htmlFor={id}
        className={`pointer-events-none absolute top-1/2 origin-left -translate-y-1/2 rounded px-1 text-ewg-base font-medium transition-all duration-150 ${
          icone ? "left-11" : "left-3"
        } ${erreur ? "text-erreur" : "text-texte-tertiaire peer-focus:text-secondaire"} peer-focus:top-0 peer-focus:left-3 peer-focus:bg-white peer-focus:text-ewg-sm peer-not-placeholder-shown:top-0 peer-not-placeholder-shown:left-3 peer-not-placeholder-shown:bg-white peer-not-placeholder-shown:text-ewg-sm`}
      >
        {libelle}
      </label>
    </div>
  );
}

function Message({ id, erreur, aide }: { id: string; erreur?: string | null; aide?: ReactNode }) {
  if (!erreur && !aide) return null;
  return (
    <p id={`${id}-message`} className={`mt-1.5 px-3 text-ewg-sm ${erreur ? "text-erreur" : "text-texte-secondaire"}`}>
      {erreur ?? aide}
    </p>
  );
}
