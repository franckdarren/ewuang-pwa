/** URL de l'API REST d'ewuang-web, sans barre finale. */
export const API_URL = (process.env.NEXT_PUBLIC_API_URL ?? "https://ewuang.ga/api").replace(/\/$/, "");

/** Site principal : documents légaux, source unique. */
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? "https://ewuang.ga").replace(/\/$/, "");

/**
 * Version des documents légaux acceptée à l'inscription.
 * Doit rester alignée sur `VERSION_DOCUMENTS` (ewuang-web,
 * `app/(legal)/_contenu/editeur.ts`) et `LiensLegaux.version` (ewuang_core).
 */
export const VERSION_DOCUMENTS = "2026-09-23";

export const LIENS_LEGAUX = {
  conditions: `${SITE_URL}/conditions`,
  confidentialite: `${SITE_URL}/confidentialite`,
} as const;

/** Miroir de `passwordPolicy.ts` (ewuang-web) — le serveur reste juge. */
export const MOT_DE_PASSE_MIN = 8;
