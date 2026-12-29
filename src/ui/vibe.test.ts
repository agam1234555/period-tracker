import { describe, expect, it } from 'vitest'
import type { Forecast } from '../engine/forecast'
import { vibeOf } from './vibe'

const f = (o: Partial<Forecast> = {}) => ({ lateBy: 0, daysUntil: 15, fertileFrom: 100, fertileTo: 106, ...o }) as Forecast
describe('vibeOf', () => {
  it('follows the cycle', () => {
    expect(vibeOf(null, null, 90, true)).toBe('none')
    expect(vibeOf(f({ daysUntil: 2 }), 2, 90, true)).toBe('period')
    expect(vibeOf(f({ lateBy: 3, daysUntil: 1 }), null, 90, true)).toBe('late')
    expect(vibeOf(f({ daysUntil: 5 }), null, 90, true)).toBe('soon')
    expect(vibeOf(f(), null, 90, true)).toBe('chill')
  })
  it('never mentions fertile days when they are hidden', () => {
    expect(vibeOf(f(), null, 103, true)).toBe('fertile')
    expect(vibeOf(f(), null, 103, false)).toBe('chill')
  })
})
