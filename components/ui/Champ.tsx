"use client";

import { useId, useState, type InputHTMLAttributes, type ReactNode } from "react";

type Props = Omit<InputHTMLAttributes<HTMLInputElement>, "id"> & {
  libelle: string;
  erreur?: string | null;
  aide?: ReactNode;
};

const CLASSES_INPUT =
  "h-12 w-full rounded-xl border bg-white px-4 text-base text-texte placeholder:text-texte-secondaire/60 focus:outline-none focus:ring-2 focus:ring-primaire/40";

/** Champ libellé. `text-base` (16 px) : en dessous, Safari iOS zoome au focus. */
export function Champ({ libelle, erreur, aide, className = "", ...rest }: Props) {
  const id = useId();
  const idMessage = `${id}-message`;
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-texte">
        {libelle}
      </label>
      <input
        id={id}
        aria-invalid={erreur ? true : undefined}
        aria-describedby={erreur || aide ? idMessage : undefined}
        className={`${CLASSES_INPUT} ${erreur ? "border-erreur" : "border-bordure"}`}
        {...rest}
      />
      {(erreur || aide) && (
        <p id={idMessage} className={`mt-1.5 text-sm ${erreur ? "text-erreur" : "text-texte-secondaire"}`}>
          {erreur ?? aide}
        </p>
      )}
    </div>
  );
}

/** Champ mot de passe avec bouton afficher / masquer (toujours présent, comme dans ewg). */
export function ChampMotDePasse({ libelle, erreur, aide, className = "", ...rest }: Omit<Props, "type">) {
  const id = useId();
  const idMessage = `${id}-message`;
  const [visible, setVisible] = useState(false);
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-texte">
        {libelle}
      </label>
      <div className="relative">
        <input
          id={id}
          type={visible ? "text" : "password"}
          aria-invalid={erreur ? true : undefined}
          aria-describedby={erreur || aide ? idMessage : undefined}
          className={`${CLASSES_INPUT} pr-12 ${erreur ? "border-erreur" : "border-bordure"}`}
          {...rest}
        />
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          aria-label={visible ? "Masquer le mot de passe" : "Afficher le mot de passe"}
          aria-pressed={visible}
          className="absolute inset-y-0 right-0 flex w-12 items-center justify-center rounded-r-xl text-texte-secondaire hover:text-primaire focus-visible:outline-2 focus-visible:outline-primaire"
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
            <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" />
            <circle cx="12" cy="12" r="3" />
            {visible && <path d="M3 3l18 18" />}
          </svg>
        </button>
      </div>
      {(erreur || aide) && (
        <p id={idMessage} className={`mt-1.5 text-sm ${erreur ? "text-erreur" : "text-texte-secondaire"}`}>
          {erreur ?? aide}
        </p>
      )}
    </div>
  );
}
