// What to expect once the forecast range has been reached and no period is logged.
// A frozen date is useless then, so the forecast is conditioned on "it has not started yet":
// the cycle length follows a t distribution (heavier tails than a normal, because real cycles have long outliers)
// around the original prediction, cut off at today. Pure; units are days since the last period start.

const DF = 4
const T80 = 1.533 // 80% of a t(4) lies within +/-1.533 scale units, which ties the scale to the 80% range
const MAX_AHEAD = 120

export const ASK_MISSED_AFTER = 7 // days past the range before asking about a missed log
export const PAUSE_AFTER = 21 // days past the range before giving up on a date

export interface Conditional { pred: number; hi: number }

/** Median and 80% upper limit of the start day, given that it is `elapsed` or later. */
export function conditionalStart(center: number, halfWidth: number, elapsed: number): Conditional {
  const scale = Math.max(1, halfWidth) / T80
  const w: number[] = []
  for (let d = elapsed; d < elapsed + MAX_AHEAD; d++) w.push((1 + ((d - center) / scale) ** 2 / DF) ** (-(DF + 1) / 2))
  const total = w.reduce((a, b) => a + b, 0)
  const at = (q: number): number => {
    let s = 0
    for (let i = 0; i < w.length; i++) { s += w[i] / total; if (s >= q) return elapsed + i }
    return elapsed + w.length - 1
  }
  return { pred: at(0.5), hi: at(0.8) }
}

/** on-time: inside or before the range. due: past the best guess's range. ask: a log was probably missed. paused: no date is honest any more. */
export type LateState = 'on-time' | 'due' | 'ask' | 'paused'
export function lateState(elapsed: number, rangeHi: number): LateState {
  const over = elapsed - rangeHi
  return over > PAUSE_AFTER ? 'paused' : over > ASK_MISSED_AFTER ? 'ask' : over > 0 ? 'due' : 'on-time'
}
