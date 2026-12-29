import { describe, expect, it } from 'vitest'
import { isoDay, type Days } from './engine/analyze'
import { listPeriods, periodSpan } from './periods'

const S = 20000, fmt = (n: number) => `d${n - S}`
const days: Days = {
  [isoDay(S)]: { p: 1, f: 2, s: ['fatigue', 'cramps'] }, [isoDay(S + 1)]: { p: 1, f: 3, s: ['cramps'] }, [isoDay(S + 2)]: { p: 1, pe: true },
  [isoDay(S + 10)]: { s: ['headache'] }, [isoDay(S + 29)]: { p: 1 },
}
describe('listPeriods', () => {
  it('gives start, end, flow and symptoms, newest first', () => {
    const [b, a] = listPeriods(days, S + 29)
    expect(a).toEqual({ start: S, end: S + 2, length: 3, open: false, flow: [2, 3, 0], symptoms: ['Cramps', 'Fatigue'] })
    expect(b).toMatchObject({ start: S + 29, length: 1, open: true })
  })
  it('writes the dates in words', () => {
    const [b, a] = listPeriods(days, S + 29)
    expect(periodSpan(a, fmt)).toBe('d0 to d2')
    expect(periodSpan(b, fmt)).toBe('d29 to now')
    expect(periodSpan({ ...b, open: false }, fmt)).toBe('d29')
  })
  it('is empty without periods', () => expect(listPeriods({}, null)).toEqual([]))
})
