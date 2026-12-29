import { describe, expect, it } from 'vitest'
import { ASK_MISSED_AFTER, conditionalStart, lateState, PAUSE_AFTER } from './late'

describe('conditionalStart', () => {
  it('never predicts a day that has gone, and the limit is not before the best guess', () => {
    for (let e = 20; e < 90; e++) {
      const c = conditionalStart(29, 3, e)
      expect(c.pred).toBeGreaterThanOrEqual(e)
      expect(c.hi).toBeGreaterThanOrEqual(c.pred)
    }
  })
  it('long before the due date it returns the original prediction', () => expect(conditionalStart(29, 3, 10).pred).toBe(29))
  it('gets less certain the later it is', () => {
    const wait = (e: number) => conditionalStart(29, 3, e).pred - e
    expect(wait(45)).toBeGreaterThan(wait(31))
  })
})
describe('lateState', () => {
  it('moves through its stages', () => {
    expect(lateState(32, 32)).toBe('on-time')
    expect(lateState(33, 32)).toBe('due')
    expect(lateState(33 + ASK_MISSED_AFTER, 32)).toBe('ask')
    expect(lateState(33 + PAUSE_AFTER, 32)).toBe('paused')
  })
})
