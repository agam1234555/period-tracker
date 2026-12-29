// Every logged period with its start and end, newest first. Pure; reads the log as it is.
import { isoDay, periodStarts, type Days } from './engine/analyze'
import { canonicalSymptoms, SYMPTOMS } from './symptoms'

export interface PeriodEntry {
  start: number
  end: number // last logged day
  length: number
  open: boolean // still going, so `end` is only the latest logged day
  flow: (0 | 1 | 2 | 3)[] // one per day; 0 = flow not logged
  symptoms: string[] // labels, in the usual order
}

export function listPeriods(days: Days, openStart: number | null): PeriodEntry[] {
  const { st, pl } = periodStarts(days)
  return st.map((start, i) => {
    const logs = Array.from({ length: pl[i] }, (_, d) => days[isoDay(start + d)])
    const keys = canonicalSymptoms(logs.flatMap((r) => r?.s ?? []))
    return {
      start, end: start + pl[i] - 1, length: pl[i], open: start === openStart,
      flow: logs.map((r) => (r?.p ? r.f ?? 0 : 0)),
      symptoms: SYMPTOMS.filter((s) => keys.includes(s.key)).map((s) => s.label),
    }
  }).reverse()
}

/** "Dec 11 to Dec 15", "Dec 11" for one day, "Dec 29 to now" while it is going. */
export const periodSpan = (p: Pick<PeriodEntry, 'start' | 'end' | 'open'>, fmt: (n: number) => string): string =>
  p.open ? `${fmt(p.start)} to now` : p.start === p.end ? fmt(p.start) : `${fmt(p.start)} to ${fmt(p.end)}`
