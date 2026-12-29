import { describe, expect, it } from 'vitest'
import { backSteps } from './useBack'

describe('backSteps', () => {
  it('steps out when Back lands above the current level', () => { expect(backSteps(1, 2)).toBe(1); expect(backSteps(0, 1)).toBe(1) })
  it('does nothing when the app moved the history itself, or on Forward', () => { expect(backSteps(1, 1)).toBe(0); expect(backSteps(2, 1)).toBe(0) })
})
