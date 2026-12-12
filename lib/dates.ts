/**
 * Dates à l'heure du Gabon. La base stocke en UTC ; Libreville est en UTC+1
 * toute l'année. Le fuseau est imposé : un téléphone réglé ailleurs (ou le
 * serveur, en UTC) afficherait sinon une heure, voire une date, décalée.
 */

const FUSEAU = "Africa/Libreville";

const JOUR = new Intl.DateTimeFormat("fr-FR", { timeZone: FUSEAU, day: "numeric", month: "long", year: "numeric" });
const JOUR_HEURE = new Intl.DateTimeFormat("fr-FR", {
  timeZone: FUSEAU,
  day: "numeric",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
});

function date(iso: string | null | undefined): Date | null {
  if (!iso) return null;
  // Certaines colonnes reviennent sans fuseau (« 2026-12-11T21:21:51.277 ») :
  // ce sont des instants UTC, on le précise pour que le navigateur ne les lise
  // pas en heure locale.
  const normalise = /[zZ]|[+-]\d\d:?\d\d$/.test(iso) ? iso : `${iso}Z`;
  const d = new Date(normalise);
  return Number.isNaN(d.getTime()) ? null : d;
}

/** « 12 décembre 2026 » */
export function formatJour(iso: string | null | undefined): string {
  const d = date(iso);
  return d ? JOUR.format(d) : "";
}

/** « 12 déc., 14:05 » */
export function formatJourHeure(iso: string | null | undefined): string {
  const d = date(iso);
  return d ? JOUR_HEURE.format(d) : "";
}

const HEURE = new Intl.DateTimeFormat("fr-FR", { timeZone: FUSEAU, hour: "2-digit", minute: "2-digit" });
const CLE_JOUR = new Intl.DateTimeFormat("fr-CA", { timeZone: FUSEAU, year: "numeric", month: "2-digit", day: "2-digit" });
const JOUR_SEMAINE = new Intl.DateTimeFormat("fr-FR", { timeZone: FUSEAU, weekday: "long", day: "numeric", month: "long" });

/** « 14:05 » */
export function formatHeure(iso: string | null | undefined): string {
  const d = date(iso);
  return d ? HEURE.format(d) : "";
}

/** Jour calendaire au Gabon, « 2026-12-12 » : clé de regroupement d'une liste. */
export function cleJour(iso: string | null | undefined): string {
  const d = date(iso);
  return d ? CLE_JOUR.format(d) : "";
}

/** Intitulé de jour d'ewg (`_buildDateLabel`) : « Aujourd'hui », « Hier », « Jeudi 10 décembre ». */
export function intituleJour(iso: string | null | undefined, maintenant: number): string {
  const d = date(iso);
  if (!d) return "";
  const cle = CLE_JOUR.format(d);
  if (cle === CLE_JOUR.format(maintenant)) return "Aujourd'hui";
  if (cle === CLE_JOUR.format(maintenant - 24 * 60 * 60 * 1000)) return "Hier";
  const texte = JOUR_SEMAINE.format(d);
  return texte.charAt(0).toUpperCase() + texte.slice(1);
}

const DELAI_RETRAIT_MS = 48 * 60 * 60 * 1000;
const DECALAGE_LIBREVILLE_MS = 60 * 60 * 1000;

/**
 * Miroir exact d'`echeanceRetrait` (ewuang-web, `app/lib/retrait.ts`) : fin du
 * jour, heure du Gabon, où expirent les 48 h comptées depuis `prete_at`.
 * Arrondi au bénéfice du client — l'échéance annoncée est une date seule.
 */
export function echeanceRetrait(preteAt: string | null | undefined, delaiHeures = 48): Date | null {
  const prete = date(preteAt);
  if (!prete) return null;
  const delai = delaiHeures > 0 ? delaiHeures * 60 * 60 * 1000 : DELAI_RETRAIT_MS;
  const local = new Date(prete.getTime() + delai + DECALAGE_LIBREVILLE_MS);
  const fin = Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate() + 1);
  return new Date(fin - DECALAGE_LIBREVILLE_MS);
}

/** Dernier jour utile du retrait (« 14 décembre 2026 »), la veille de la borne. */
export function dernierJourRetrait(echeance: Date): string {
  return JOUR.format(new Date(echeance.getTime() - 1));
}
