// Demo mode (?demo in the URL): invented sample data, so the app can be explored without logging anything.
// Pure, apart from reading the URL. The data is rebuilt around today's date on every visit.
import { isoDay, type DayRecord, type Days } from './engine/analyze'

export const isDemo = (search: string = typeof location === 'undefined' ? '' : location.search): boolean =>
  new URLSearchParams(search).has('demo')

/** Completed cycle lengths, oldest first. Invented: a mildly irregular cycle averaging 29 days. */
export const DEMO_CYCLES: readonly number[] = [29, 31, 28, 30, 27, 29, 28, 30]
/** How far into the current cycle the demo starts (1 = first day of a period). */
export const DEMO_CYCLE_DAY = 19

/** Sample log ending today: 8 completed cycles, plus the current one with a confirmed temperature rise. */
export function demoDays(today: number): Days {
  const out: Days = {}
  const put = (n: number, rec: DayRecord) => { if (n <= today) out[isoDay(n)] = { ...out[isoDay(n)], ...rec } }
  const current = today - (DEMO_CYCLE_DAY - 1)
  let start = current - DEMO_CYCLES.reduce((a, b) => a + b, 0)

  for (const [i, len] of [...DEMO_CYCLES, 29].entries()) {
    const plen = i % 3 === 1 ? 4 : 5
    for (let d = 0; d < plen; d++) put(start + d, { p: 1, f: d === 0 ? 2 : d < 3 ? 3 : 1, ...(d === plen - 1 ? { pe: true } : {}) })
    put(start, { s: ['cramps', 'fatigue'], m: 2 })
    put(start + 1, { s: ['cramps'], m: 3 })
    put(start + 8, { m: 4 })
    put(start + 12, { m: 5 })
    if (i % 2 === 0) put(start + 10, { s: ['headache'] })
    put(start + len - 4, { s: ['bloating'], m: 3 })
    put(start + len - 2, { s: ['breast_tenderness', 'bloating'], m: 2 })

    // Temperatures for the last four cycles: about 36.4 C before ovulation, about 36.75 C after.
    if (i >= DEMO_CYCLES.length - 3) {
      const ov = len - 14
      for (let d = 5; d < len; d++) put(start + d, { t: Number(((d <= ov ? 36.4 : 36.75) + ((d * 7) % 5 - 2) * 0.02).toFixed(2)) })
    }
    start += len
  }
  return out
}
