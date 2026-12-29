import { describe, expect, it } from 'vitest'
import { forecastText, type ForecastTextInput } from './forecastText'

const fmt = (n: number) => `d${n}`
const base: ForecastTextInput = { daysUntil: 10, lateBy: 0, late: 'on-time', ovSource: null, rangeLo: 108, rangeHi: 112, nextStart: 110, fertileFrom: 95, fertileTo: 101, ovulation: 97, ovulationConfirmed: false, cyclesUsed: 5, avgCycle: 28.2, variability: 1.2, weightOv: 0 }
const t = (o: Partial<ForecastTextInput> = {}) => forecastText({ ...base, ...o }, fmt)

describe('headline', () => {
  it('future, singular/plural, today', () => {
    expect(t({ daysUntil: 10 }).headline).toBe('In 10 days')
    expect(t({ daysUntil: 1 }).headline).toBe('In 1 day')
    expect(t({ daysUntil: 0 }).headline).toBe('Expected today')
  })
  it('late: counts from the original date, and pauses in the end', () => {
    expect(t({ lateBy: 1 }).headline).toBe('1 day late')
    expect(t({ lateBy: 3 }).headline).toBe('3 days late')
    expect(t({ lateBy: 40, late: 'paused' })).toMatchObject({ headline: 'Forecast paused', range: '', askMissed: true })
  })
})

describe('late status', () => {
  it('no status when not late', () => expect(t({ daysUntil: 3 }).status).toBeNull())
  it('late but still inside the range says so', () => expect(t({ lateBy: 1 }).status).toBe('Still within your usual range.'))
  it('late beyond the range, then asks about a missed log', () => {
    expect(t({ lateBy: 3, late: 'due' }).status).toMatch(/Later than your usual range.*many reasons/)
    expect(t({ lateBy: 3, late: 'due' }).askMissed).toBe(false)
    expect(t({ lateBy: 12, late: 'ask' })).toMatchObject({ askMissed: true, range: 'Most likely by d112', best: null })
  })
})

describe('learning vs known cycles', () => {
  it('fewer than 2 cycles: honest "still learning", no average claimed', () => {
    for (const n of [0, 1]) {
      const l = t({ cyclesUsed: n }).cycleLine
      expect(l).toMatch(/Still learning/)
      expect(l).not.toMatch(/average/)
    }
  })
  it('2+ cycles: average and spread in plain words', () => {
    expect(t().cycleLine).toBe('Your cycles average 28 days and usually vary by about 1 day.')
    expect(t({ variability: 0.4 }).cycleLine).toMatch(/less than a day/)
    expect(t({ variability: 3.6 }).cycleLine).toMatch(/about 4 days/)
  })
})

describe('estimated vs confirmed ovulation', () => {
  it('estimate: labelled as estimated, with a fertile-window caveat and no temperature note', () => {
    const x = t()
    expect(x.ovulation).toBe('Estimated ovulation: d97')
    expect(x.fertileNote).toMatch(/estimated .* can be off/)
    expect(x.blendNote).toBeNull()
  })
  it('confirmed by temperature: says so, no caveat, shows the temperature weight', () => {
    const x = t({ ovulationConfirmed: true, ovSource: 'temp', weightOv: 0.62 })
    expect(x.ovulation).toBe('Ovulation confirmed by temperature: d97')
    expect(x.fertileNote).toBeNull()
    expect(x.blendNote).toMatch(/temperature \(62%\)/)
  })
})

it('formats ranges with the supplied formatter', () => {
  const x = t()
  expect(x.range).toBe('d108 to d112')
  expect(x.best).toBe('d110')
  expect(x.fertile).toBe('d95 to d101')
})
