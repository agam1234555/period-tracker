import { describe, expect, it } from 'vitest'
import { DEMO_CYCLE_DAY, DEMO_CYCLES, demoDays, isDemo } from './demo'
import { dayNum, periodStarts } from './engine/analyze'
import { forecast } from './engine/forecast'
import { computeInsights } from './insights'
import { exportBackup, validateBackup } from './backup'

const DATES = ['2026-01-05', '2026-03-29', '2026-12-31', '2028-02-29'].map(dayNum)

describe('isDemo', () => {
  it('is on only when the URL asks for it', () => {
    for (const s of ['?demo', '?demo=1', '?x=1&demo']) expect(isDemo(s)).toBe(true)
    for (const s of ['', '?', '?x=demo', '?demos']) expect(isDemo(s)).toBe(false)
  })
})

describe('demoDays', () => {
  it('gives the intended cycles on any date and never logs the future', () => {
    for (const today of DATES) {
      const days = demoDays(today)
      const { st } = periodStarts(days)
      expect(st.slice(1).map((s, i) => s - st[i])).toEqual(DEMO_CYCLES)
      expect(Object.keys(days).every((d) => dayNum(d) <= today)).toBe(true)
    }
  })
  it('shows a forecast with ovulation confirmed from temperature', () => {
    for (const today of DATES) {
      const f = forecast(demoDays(today), today)!
      expect(f.cycleDay).toBe(DEMO_CYCLE_DAY)
      expect(f.ovulationConfirmed).toBe(true)
      expect(f.daysUntil).toBeGreaterThan(5)
      expect(f.daysUntil).toBeLessThan(15)
    }
  })
  it('gives the insights screen something to say', () => {
    const r = computeInsights(demoDays(DATES[0]))
    expect(r.trackedCycles).toBe(DEMO_CYCLES.length)
    expect(JSON.stringify(r)).toMatch(/cramps/)
  })
  it('is valid data: it survives a backup round trip', () => {
    const days = demoDays(DATES[0])
    const r = validateBackup(exportBackup(days, new Date('2026-01-05T10:00:00Z')))
    expect(r.ok && r.days).toEqual(days)
  })
})
