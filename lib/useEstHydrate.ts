import { useSyncExternalStore } from "react";

const sAbonner = () => () => {};

/**
 * `false` au rendu serveur et à l'hydratation, `true` ensuite. Pour tout
 * affichage qui dépend de l'appareil (panier en `localStorage`) : sans lui, le
 * HTML serveur (panier vide) et le premier rendu client divergeraient.
 */
export function useEstHydrate(): boolean {
  return useSyncExternalStore(
    sAbonner,
    () => true,
    () => false,
  );
}
