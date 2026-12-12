import type { ButtonHTMLAttributes } from "react";

type Props = ButtonHTMLAttributes<HTMLButtonElement> & {
  variante?: "primaire" | "secondaire" | "texte";
};

const STYLES: Record<NonNullable<Props["variante"]>, string> = {
  primaire:
    "bg-primaire text-white shadow-sm hover:bg-primaire/90 active:scale-[0.98] disabled:bg-primaire/50",
  secondaire:
    "border border-primaire text-primaire bg-white hover:bg-surface active:scale-[0.98] disabled:opacity-50",
  texte: "text-primaire underline-offset-4 hover:underline disabled:opacity-50",
};

export function Bouton({ variante = "primaire", className = "", type = "button", ...rest }: Props) {
  const taille = variante === "texte" ? "px-1 py-1" : "h-12 w-full rounded-xl px-5";
  return (
    <button
      type={type}
      className={`${taille} inline-flex items-center justify-center gap-2 font-semibold transition-[transform,background-color] duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primaire disabled:cursor-not-allowed ${STYLES[variante]} ${className}`}
      {...rest}
    />
  );
}
