// Wording for the forecast. Pure, so the messages for "few cycles", "late" and "estimated" are testable.
import type { Forecast } from '../engine/forecast'

export type ForecastTextInput = Pick<Forecast, 'daysUntil' | 'lateBy' | 'late' | 'rangeLo' | 'rangeHi' | 'nextStart' | 'fertileFrom' | 'fertileTo' | 'ovulation' | 'ovulationConfirmed' | 'ovSource' | 'cyclesUsed' | 'avgCycle' | 'variability' | 'weightOv'>

export interface ForecastText {
  headline: string
  status: string | null // late / within-range note
  range: string
  best: string | null
  fertile: string
  ovulation: string
  fertileNote: string | null // only when ovulation is an estimate
  cycleLine: string
  blendNote: string | null
  askMissed: boolean
}

const days = (n: number) => `${n} day${n === 1 ? '' : 's'}`

export function forecastText(f: ForecastTextInput, fmt: (day: number) => string): ForecastText {
  const paused = f.late === 'paused', isLate = f.lateBy > 0
  const status = !isLate ? null
    : paused ? 'Too much time has passed to give an honest date. Log your last period to restart the forecast.'
    : f.late === 'ask' ? 'Did a period go unlogged? If not, cycles can run late for many reasons.'
    : f.late === 'due' ? 'Later than your usual range. Cycles can run late for many reasons.'
    : 'Still within your usual range.'
  const v = Math.round(f.variability)
  const src = f.ovSource === 'lh' ? 'LH test' : 'temperature'
  return {
    headline: paused ? 'Forecast paused' : isLate ? `${days(f.lateBy)} late` : f.daysUntil === 0 ? 'Expected today' : `In ${days(f.daysUntil)}`,
    status,
    range: paused ? '' : isLate ? `Most likely by ${fmt(f.rangeHi)}` : `${fmt(f.rangeLo)} to ${fmt(f.rangeHi)}`,
    best: isLate ? null : fmt(f.nextStart),
    fertile: `${fmt(f.fertileFrom)} to ${fmt(f.fertileTo)}`,
    ovulation: !f.ovulationConfirmed ? `Estimated ovulation: ${fmt(f.ovulation)}`
      : f.ovSource === 'lh' ? `Ovulation expected from your LH test: ${fmt(f.ovulation)}` : `Ovulation confirmed by temperature: ${fmt(f.ovulation)}`,
    fertileNote: f.ovulationConfirmed ? null : 'The fertile window is estimated from your cycle length and can be off by several days.',
    cycleLine: f.cyclesUsed < 2
      ? 'Still learning your cycle. This is a rough guess until you have logged a few periods.'
      : `Your cycles average ${Math.round(f.avgCycle)} days and usually vary by ${v < 1 ? 'less than a day' : `about ${days(v)}`}.`,
    blendNote: f.ovulationConfirmed ? `Combines your ${src} (${Math.round(f.weightOv * 100)}%) with your cycle history.` : null,
    askMissed: f.late === 'ask' || paused,
  }
}
