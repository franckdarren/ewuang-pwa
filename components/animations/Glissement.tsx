import Link from "next/link";
import { ViewTransition, type ComponentProps, type ReactNode } from "react";

/**
 * Transitions entre écrans, comme le `PageTransitionsTheme` d'ewg sur iOS
 * (`CupertinoPageTransitionsBuilder`) : une sous-page arrive de la droite par-
 * dessus la page courante, qui recule d'un tiers ; le retour fait l'inverse.
 * Un changement d'onglet, lui, reste instantané (coquille ewg).
 *
 * Mécanique : React `<ViewTransition>` + types de transition posés par les
 * liens. `<Glissement>` enveloppe le contenu de chaque page ; `LienAvant` /
 * `LienRetour` marquent la navigation. Sans type (onglets, retour navigateur),
 * aucune animation. Les classes sont distinctes pour l'entrée et la sortie :
 * c'est ce qui permet de mettre la bonne page au-dessus (globals.css).
 */

export function Glissement({ children }: { children: ReactNode }) {
  return (
    <ViewTransition
      enter={{ "nav-avant": "avant-entree", "nav-retour": "retour-entree", default: "none" }}
      exit={{ "nav-avant": "avant-sortie", "nav-retour": "retour-sortie", default: "none" }}
      default="none"
    >
      {children}
    </ViewTransition>
  );
}

type PropsLien = Omit<ComponentProps<typeof Link>, "transitionTypes">;

/** Lien vers une sous-page (push) : la nouvelle page glisse depuis la droite. */
export function LienAvant(props: PropsLien) {
  return <Link {...props} transitionTypes={["nav-avant"]} />;
}

/** Lien de retour (bouton retour d'en-tête) : glissement inverse. */
export function LienRetour(props: PropsLien) {
  return <Link {...props} transitionTypes={["nav-retour"]} />;
}
