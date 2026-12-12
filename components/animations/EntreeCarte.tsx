import type { CSSProperties, ReactNode } from "react";

/**
 * `EntreeCarte` d'ewg (components/fondu.dart) : chaque élément d'une liste
 * apparaît en fondu en montant de 3 %, 220 ms, en cascade de 40 ms — les huit
 * premiers seulement ; au-delà, le défilement les fait entrer un par un.
 * Pur CSS (`.entree-carte` dans globals.css) : aucun JavaScript, et coupé par
 * « réduire les animations ».
 */
export function EntreeCarte({ rang, children, className = "" }: { rang: number; children: ReactNode; className?: string }) {
  return (
    <div className={`entree-carte ${className}`} style={{ "--rang": rang } as CSSProperties}>
      {children}
    </div>
  );
}
