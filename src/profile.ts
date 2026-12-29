// The few facts about a person that change the forecast: birth year and, if they know it, their usual cycle length.
// Both are optional and stay on the device. Pure.
import { DEFAULT_PRIOR, type Prior } from './engine/analyze'

export interface Profile {
  birthYear?: number
  usualCycle?: number // days, as the person describes it
  showFertile?: boolean // undefined = automatic (off under 18)
  teen?: true // the first Android app stored only an age group; this keeps 'under 18' until a birth year is given
}

export const USUAL_MIN = 18
export const USUAL_MAX = 60
export const AGE_MIN = 8
export const AGE_MAX = 65

const int = (v: unknown, lo: number, hi: number): number | undefined =>
  typeof v === 'number' && Number.isInteger(v) && v >= lo && v <= hi ? v : undefined

/** Keep known, plausible fields only. Safe on anything read from storage or a file. */
export function cleanProfile(v: unknown): Profile {
  if (typeof v !== 'object' || v === null) return {}
  const r = v as Record<string, unknown>
  const out: Profile = {}
  const by = int(r.birthYear, 1920, 2100), uc = int(r.usualCycle, USUAL_MIN, USUAL_MAX)
  if (by !== undefined) out.birthYear = by
  if (uc !== undefined) out.usualCycle = uc
  if (typeof r.showFertile === 'boolean') out.showFertile = r.showFertile
  if (by === undefined && r.teen === true) out.teen = true
  return out
}

/** Age this year. A birth year alone can be one year too high, which does not matter for these bands. */
export const ageOf = (p: Profile, year: number): number | null => (p.birthYear === undefined ? null : year - p.birthYear)
export const isTeen = (p: Profile, year: number): boolean => { const age = ageOf(p, year); return age === null ? p.teen === true : age < 18 }

/** Settings from the first Android app: { ageBand: 'under18' | '18to39' | '40plus' }. Only under 18 changes anything here. */
export const withOldAgeBand = (p: Profile, band: unknown): Profile => (p.birthYear === undefined && band === 'under18' ? { ...p, teen: true } : p)

/**
 * Typical cycle length and person-level spread by age.
 *  under 18: mean 32.2 d in the first two years after the first period (Adams Hillard 2008, PMC2644006);
 *            spread from under-20s with regular cycles (Mahalingaiah 2025, PMC12915291).
 *  18 to 44: means from 612,613 cycles (Bull 2019, PMC6710244); spreads from 163,275 cycles (Li 2023, PMC10226714).
 *  45+:      Li 2023 differences. The 50+ spread (11.2 d there) is capped at 8 so a new user still gets a usable range.
 * Python copy: research/compare_engines.py.
 */
export const AGE_BANDS: readonly { under: number; mu: number; sd: number }[] = [
  { under: 18, mu: 32, sd: 6.1 },
  { under: 25, mu: 30.3, sd: 5.1 },
  { under: 30, mu: 29.9, sd: 4.7 },
  { under: 35, mu: 29.2, sd: 4.3 },
  { under: 40, mu: 28.2, sd: 3.8 },
  { under: 45, mu: 27.4, sd: 4.0 },
  { under: 50, mu: 28, sd: 5.4 },
  { under: Infinity, mu: 30, sd: 8 },
]

/** Where this person's forecast starts. Their own usual length beats the average for their age. */
export function priorFor(p: Profile, year: number): Prior {
  const age = ageOf(p, year)
  const band = age === null ? (isTeen(p, year) ? AGE_BANDS[0] : DEFAULT_PRIOR) : AGE_BANDS.find((b) => age < b.under)!
  return { mu: p.usualCycle ?? band.mu, sd: band.sd }
}

/** Usual limits. Teenagers: 21-45 days (Popat 2008, PMC2755071). Adults: 24-38 days, up to 8 days of bleeding (FIGO, via Merck Manual). */
export interface Limits { min: number; max: number; bleed: number; teen: boolean }
export function limitsFor(age: number | null, teen = age !== null && age < 18): Limits {
  return teen ? { min: 21, max: 45, bleed: 7, teen: true } : { min: 24, max: 38, bleed: 8, teen: false }
}

/** Fertile days are hidden by default under 18: many early cycles have no ovulation, so an estimate would mislead. */
export const fertileShown = (p: Profile, year: number): boolean => p.showFertile ?? !isTeen(p, year)
