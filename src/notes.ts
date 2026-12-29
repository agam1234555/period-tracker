// "Worth mentioning to a doctor": plain comparisons of logged cycles with published limits. Never a diagnosis. Pure.
import type { History } from './history'
import type { Limits } from './profile'

export interface Note { key: 'long' | 'short' | 'varies' | 'bleeding' | 'gap'; text: string }

export const NOTE_MIN_CYCLES = 3
export const VARY_LIMIT = 9 // days between shortest and longest; the widest adult limit, so it errs towards staying quiet
export const GAP_DAYS = 90 // no period for three months deserves a check at any age

export function cycleNotes(h: History, lim: Limits): Note[] {
  const out: Note[] = []
  const cur = h.rows.find((r) => r.inProgress)
  if (cur?.dayNumber && cur.dayNumber > GAP_DAYS) out.push({ key: 'gap', text: `No period is logged for ${cur.dayNumber - 1} days. A gap of three months or more is worth checking, unless a pregnancy, a hormonal method or missed logging explains it.` })
  const recent = h.rows.filter((r) => r.counted).slice(0, 6)
  const lens = recent.map((r) => r.length as number)
  if (lens.length >= NOTE_MIN_CYCLES) {
    const long = lens.filter((x) => x > lim.max).length, short = lens.filter((x) => x < lim.min).length
    const who = lim.teen ? 'for teenagers' : 'for adults'
    if (long >= 2) out.push({ key: 'long', text: `${long} of your last ${lens.length} cycles were longer than ${lim.max} days. The usual range ${who} is ${lim.min} to ${lim.max}.` })
    if (short >= 2) out.push({ key: 'short', text: `${short} of your last ${lens.length} cycles were shorter than ${lim.min} days. The usual range ${who} is ${lim.min} to ${lim.max}.` })
    const spread = Math.max(...lens) - Math.min(...lens)
    // Large swings are expected in the first years, so this one is for adults only.
    if (!lim.teen && spread > VARY_LIMIT) out.push({ key: 'varies', text: `Your last ${lens.length} cycles differ by ${spread} days. Up to about ${VARY_LIMIT} is usual.` })
  }
  const heavy = h.rows.filter((r) => !r.inProgress).slice(0, 6).filter((r) => r.periodLen > lim.bleed).length
  if (heavy >= 2) out.push({ key: 'bleeding', text: `${heavy} recent periods lasted more than ${lim.bleed} days.` })
  return out
}
