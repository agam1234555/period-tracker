import { describe, expect, it } from 'vitest'
import { isoDay, type Days } from './engine/analyze'
import { forecast } from './engine/forecast'
import { computeHistory } from './history'
import { cycleNotes } from './notes'
import { ageOf, cleanProfile, fertileShown, limitsFor, priorFor, withOldAgeBand, isTeen } from './profile'

const Y = 2026, S = 20000
const log = (starts: number[], plen = 5): Days => {
  const d: Days = {}
  for (const s of starts) for (let i = 0; i < plen; i++) d[isoDay(S + s + i)] = { p: 1 }
  return d
}

describe('profile', () => {
  it('drops anything implausible', () => {
    expect(cleanProfile({ birthYear: 1800, usualCycle: 5, showFertile: 'yes', x: 1 })).toEqual({})
    expect(cleanProfile(null)).toEqual({})
    expect(cleanProfile({ birthYear: 2011, usualCycle: 39 })).toEqual({ birthYear: 2011, usualCycle: 39 })
  })
  it('a 15-year-old starts from a longer cycle than an adult', () => {
    expect(ageOf({ birthYear: 2011 }, Y)).toBe(15)
    const next = (birthYear: number) => forecast(log([0]), S + 6, priorFor({ birthYear }, Y))!.nextStart - S
    expect(next(2011)).toBe(32)
    expect(next(1984)).toBe(27)
  })
  it('a usual length of 39 days is used from the first forecast', () => {
    expect(forecast(log([0]), S + 6, priorFor({ birthYear: 2011, usualCycle: 39 }, Y))!.nextStart - S).toBe(39)
  })
  it('real logs take over from the starting point', () => {
    const f = forecast(log([0, 39, 78, 117, 156, 195, 234]), S + 240, priorFor({ birthYear: 2011 }, Y))!
    expect(f.nextStart - S - 234).toBeGreaterThanOrEqual(36)
  })
  it('fertile days are hidden under 18 unless switched on', () => {
    expect(fertileShown({ birthYear: 2011 }, Y)).toBe(false)
    expect(fertileShown({ birthYear: 2011, showFertile: true }, Y)).toBe(true)
    expect(fertileShown({}, Y)).toBe(true)
  })
})

describe('cycle notes', () => {
  const h = (starts: number[], today: number, plen = 5) => computeHistory(log(starts, plen), S + today)
  it('40-day cycles are normal at 15 and noted at 30', () => {
    const x = h([0, 40, 80, 120], 125)
    expect(cycleNotes(x, limitsFor(15))).toEqual([])
    expect(cycleNotes(x, limitsFor(30)).map((n) => n.key)).toEqual(['long'])
  })
  it('says nothing about ordinary cycles or too little data', () => {
    expect(cycleNotes(h([0, 28, 57, 85], 90), limitsFor(30))).toEqual([])
    expect(cycleNotes(h([0, 45, 90], 95), limitsFor(30))).toEqual([])
  })
  it('notes a three-month gap, long bleeding and wide swings', () => {
    expect(cycleNotes(h([0], 95), limitsFor(15)).map((n) => n.key)).toEqual(['gap'])
    expect(cycleNotes(h([0, 28, 57, 85], 95, 9), limitsFor(30)).map((n) => n.key)).toEqual(['bleeding'])
    expect(cycleNotes(h([0, 25, 62, 90], 95), limitsFor(30)).map((n) => n.key)).toEqual(['varies'])
  })
})

describe('age group from the first Android app', () => {
  it('keeps an under-18 person on the teenage start with fertile days hidden', () => {
    const p = withOldAgeBand({}, 'under18')
    expect(priorFor(p, 2026).mu).toBe(32)
    expect(fertileShown(p, 2026)).toBe(false)
    expect(isTeen(cleanProfile(p), 2026)).toBe(true)
  })
  it('gives way to a birth year, and other groups change nothing', () => {
    expect(isTeen(withOldAgeBand({ birthYear: 1999 }, 'under18'), 2026)).toBe(false)
    expect(isTeen(cleanProfile({ birthYear: 1999, teen: true }), 2026)).toBe(false)
    expect(withOldAgeBand({}, '40plus')).toEqual({})
  })
})
