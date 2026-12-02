import { t } from "./i18n";

/**
 * Lowest capo value: negative values mean the whole instrument is tuned down that many semitones.
 * In ChordPro files this is written as {x-tune-down: n} plus the equivalent {capo}.
 */
export const MIN_CAPO = -2;
export const MAX_CAPO = 12;

export function clampCapo(capo: number): number {
  return Math.min(MAX_CAPO, Math.max(MIN_CAPO, Math.round(capo) || 0));
}

export function capoLabel(capo: number): string {
  if (capo === -1) return t("capo.downHalf");
  if (capo === -2) return t("capo.downWhole");
  return capo ? t("capo.fret", { fret: capo }) : t("capo.none");
}

/** Capo fret giving the same pitch classes as tuning down: half step ≈ capo 11, whole step ≈ capo 10. */
export function equivalentCapo(capo: number): number {
  return capo < 0 ? 12 + capo : capo;
}
