import { describe, expect, it } from 'vitest'
import { dayNum, isoDay, type Days } from './analyze'
import { forecast } from './forecast'

// Regular 28-day cycles starting 2026-01-01, 5-day periods.
function regular(n: number): Days {
  const d: Days = {}
  const base = dayNum('2026-01-01')
  for (let c = 0; c < n; c++) for (let i = 0; i < 5; i++) d[isoDay(base + c * 28 + i)] = { p: 1 }
  return d
}

describe('display fields', () => {
  const days = regular(6)
  const last = dayNum('2026-01-01') + 5 * 28
  const f = forecast(days, last + 10)!

  it('cycle day, last start, period length', () => {
    expect(f.lastStart).toBe(last)
    expect(f.cycleDay).toBe(11)
    expect(f.periodLen).toBe(5)
  })
  it('next start is consistent with rounded range and daysUntil', () => {
    expect(f.rangeLo).toBeLessThan(f.nextStart)
    expect(f.rangeHi).toBeGreaterThan(f.nextStart)
    expect(f.daysUntil).toBe(f.nextStart - (last + 10))
  })
  it('fertile window surrounds ovulation; unconfirmed when no temps', () => {
    expect(f.ovulationConfirmed).toBe(false)
    expect(f.fertileFrom).toBeLessThan(f.ovulation)
    expect(f.fertileTo).toBeGreaterThan(f.ovulation)
  })
  it('when late, the forecast moves on instead of showing a date that has gone', () => {
    const late = forecast(days, last + 40)!
    expect(late.lateBy).toBe(12)
    expect(late.daysUntil).toBeGreaterThanOrEqual(0)
    expect(late.rangeLo).toBe(last + 40)
    expect(late.rangeHi).toBeGreaterThanOrEqual(late.nextStart)
  })
  it('later cycles follow the shown prediction and their windows widen', () => {
    f.later.forEach((x, i) => expect(Math.abs(x.s - f.nextStart - 28 * (i + 1))).toBeLessThanOrEqual(1))
    expect(f.later[2].w).toBeGreaterThanOrEqual(f.later[0].w)
  })
  it('confidence is Learning with <2 cycles, High for steady cycles', () => {
    expect(forecast(regular(1), last)!.confidence).toBe('Learning')
    expect(f.confidence).toBe('High')
  })
})
