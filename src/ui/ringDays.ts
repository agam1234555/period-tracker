// What each seed of the ring stands for. Pure, so the picture and its words cannot disagree.
import { isoDay, type Days } from '../engine/analyze'
import type { Forecast } from '../engine/forecast'

export const MAX_SEEDS = 75
export type SeedKind = 'period' | 'exp' | 'predicted' | 'fertile' | 'plain'
export interface Seed { day: number; kind: SeedKind; flow: number; text: string }

const TEXT: Record<SeedKind, string> = { period: 'Period', exp: 'Period expected', predicted: 'Period may start', fertile: 'Fertile window', plain: 'Nothing expected' }

export function ringSeeds(days: Days, f: Forecast, today: number, expected: readonly number[], showFertile: boolean): Seed[] {
  const end = f.late === 'paused' ? today : Math.max(f.rangeHi, today)
  return Array.from({ length: Math.min(MAX_SEEDS, end - f.lastStart + 1) }, (_, i) => {
    const day = f.lastStart + i, r = days[isoDay(day)]
    const kind: SeedKind = r?.p ? 'period'
      : expected.includes(day) ? 'exp'
      : f.late !== 'paused' && day >= f.rangeLo && day >= today ? 'predicted'
      : showFertile && day >= f.fertileFrom && day <= f.fertileTo ? 'fertile' : 'plain'
    const ov = showFertile && day === f.ovulation && kind === 'fertile'
    return { day, kind, flow: r?.f ?? 2, text: ov ? (f.ovulationConfirmed ? 'Ovulation' : 'Ovulation likely') : kind === 'plain' && day < today ? 'Between periods' : TEXT[kind] }
  })
}

/** Which seed is under a point, measured from the ring's centre (y grows downwards). Null in the middle. */
export function seedAt(x: number, y: number, n: number, inner: number): number | null {
  if (Math.hypot(x, y) < inner) return null
  const turn = (Math.atan2(x, -y) / (2 * Math.PI) + 1) % 1
  return Math.round(turn * n) % n
}
