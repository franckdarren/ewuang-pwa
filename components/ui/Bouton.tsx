import type { ButtonHTMLAttributes } from "react";
import { Icone, type NomIcone } from "@/components/ui/Icone";

type Props = ButtonHTMLAttributes<HTMLButtonElement> & {
  variante?: "primaire" | "secondaire" | "texte";
  /** Icône après le libellé (ex. la flèche des boutons « Se connecter » / « Créer mon compte »). */
  iconeApres?: NomIcone;
  /** Icône avant le libellé (ex. la vitrine de « Continuer en tant qu'invité »). */
  iconeAvant?: NomIcone;
};

/**
 * Boutons d'ewg :
 * - primaire : 56 px, arrondi 16, aplat primaire, texte 16/700 blanc espacé 0,3 ;
 * - secondaire : contour primaire à 25 %, arrondi 12, texte 16/600 primaire ;
 * - texte : lien d'action souligné au survol.
 * Pressé : léger enfoncement, comme les `AnimatedScale` d'ewg.
 */
const STYLES: Record<NonNullable<Props["variante"]>, string> = {
  primaire:
    "h-14 w-full rounded-2xl bg-primaire px-6 texte-bouton text-white disabled:bg-primaire/40",
  secondaire:
    "min-h-13 w-full rounded-xl border border-primaire/25 bg-transparent px-6 text-ewg-lg font-semibold text-primaire disabled:opacity-50",
  texte: "px-1 py-1 text-ewg-base font-semibold text-secondaire-fonce underline-offset-4 hover:underline disabled:opacity-50",
};

export function Bouton({ variante = "primaire", iconeApres, iconeAvant, className = "", type = "button", children, ...rest }: Props) {
  return (
    <button
      type={type}
      className={`inline-flex items-center justify-center gap-2 transition-transform duration-[120ms] ease-in-out active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-secondaire disabled:cursor-not-allowed disabled:active:scale-100 ${STYLES[variante]} ${className}`}
      {...rest}
    >
      {iconeAvant && <Icone nom={iconeAvant} taille={20} />}
      {children}
      {iconeApres && <Icone nom={iconeApres} taille={20} />}
    </button>
  );
}
