import { describe, expect, it } from 'vitest'
import { isoDay, type Days } from '../engine/analyze'
import { forecast } from '../engine/forecast'
import { ringSeeds, seedAt } from './ringDays'

const S = 20000
const days: Days = {}
for (const s of [0, 28, 56, 84]) for (let i = 0; i < 5; i++) days[isoDay(S + s + i)] = { p: 1 }
const at = (today: number, fertile = true) => { const f = forecast(days, S + today)!; return { f, seeds: ringSeeds(days, f, S + today, [], fertile) } }

describe('ringSeeds', () => {
  it('runs from the last start to the end of the range', () => {
    const { f, seeds } = at(94)
    expect(seeds[0]).toMatchObject({ day: S + 84, kind: 'period' })
    expect(seeds.at(-1)).toMatchObject({ day: f.rangeHi, kind: 'predicted' })
    expect(seeds.find((s) => s.day === f.ovulation)!.text).toBe('Ovulation likely')
  })
  it('hides fertile days when they are switched off', () => expect(at(94, false).seeds.some((s) => s.kind === 'fertile' || /Ovulation/.test(s.text))).toBe(false))
  it('has no predictions while paused', () => expect(at(84 + 62).seeds.some((s) => s.kind === 'predicted')).toBe(false))
})
describe('seedAt', () => {
  it('starts at the top and goes clockwise', () => {
    expect([[0, -100], [100, 0], [0, 100], [-100, 0]].map(([x, y]) => seedAt(x, y, 28, 80))).toEqual([0, 7, 14, 21])
    expect(seedAt(-1, -100, 28, 80)).toBe(0)
    expect(seedAt(10, 10, 28, 80)).toBeNull()
  })
})
