// Plain-text and table data for the summary a person can take to an appointment. Pure.
import type { History } from './history'
import type { Insights } from './insights'
import type { Note } from './notes'
import { PHASE_TEXT } from './insights'

export interface ReportData { made: string; age: number | null; facts: [string, string][]; cycles: { start: string; end: string; length: string; period: string }[]; symptoms: string[]; notes: string[] }

export function buildReport(h: History, i: Insights, notes: Note[], age: number | null, today: number, fmt: (n: number) => string): ReportData {
  const d = (x: number | null) => (x === null ? 'Not enough data' : `${Math.round(x)} days`)
  const latest = h.rows[0]
  return {
    made: fmt(today), age,
    facts: [
      ['Last period', latest ? `${fmt(latest.start)} to ${fmt(latest.start + latest.periodLen - 1)}` : 'None logged'],
      ['Average cycle', d(h.avgCycle)],
      ['Shortest and longest', h.shortest === null ? 'Not enough data' : `${h.shortest} and ${h.longest} days`],
      ['Average period', d(h.avgPeriod)],
      ['Completed cycles counted', String(h.counted)],
    ],
    cycles: h.rows.slice(0, 12).map((r) => ({ start: fmt(r.start), end: fmt(r.start + r.periodLen - 1), length: r.length === null ? 'Current' : `${r.length} days${r.counted ? '' : ' (not counted)'}`, period: `${r.periodLen} day${r.periodLen === 1 ? '' : 's'}` })),
    symptoms: i.symptoms.map((s) => `${s.label}: mostly ${PHASE_TEXT[s.phase]} (logged on ${s.days} days in ${s.cycles} cycles)`),
    notes: notes.map((n) => n.text),
  }
}

export function reportText(r: ReportData): string {
  const block = (title: string, lines: string[]) => (lines.length ? ['', title, ...lines] : [])
  return [
    `Cycle summary, ${r.made}`, ...(r.age === null ? [] : [`Age: about ${r.age}`]),
    ...r.facts.map(([k, v]) => `${k}: ${v}`),
    ...block('Recent cycles', r.cycles.map((c) => `Period ${c.start} to ${c.end} (${c.period}), cycle ${c.length}`)),
    ...block('Symptom patterns', r.symptoms), ...block('Worth mentioning', r.notes),
    '', 'Self-logged in the Cycle app. Not a diagnosis.',
  ].join('\n')
}
