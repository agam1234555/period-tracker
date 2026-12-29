// Glue: analyze() (cycle-length + ovulation inputs) + blend.ts (weighting + range) -> the forecast the UI shows.
// The per-user error Track is REBUILT from the logs on every call by replaying each completed cycle, so
// edits, deletions and undo of past logs can never leave stale stored state.
import { analyzeCore, DEFAULT_PRIOR, lhOf, periodStarts, tempsOf, type Days, type OvSource, type Prior } from './analyze'
import { blend, emptyTrack, halfWidth, recordOutcome, type Track } from './blend'
import { conditionalStart, lateState, type LateState } from './late'

export interface Forecast {
  /** Predicted next period start as an absolute day number (fractional; round only for display). */
  start: number
  /** Range half-width in days: start +/- halfWidth. */
  halfWidth: number
  /** Weight given to the ovulation-based prediction (0 when ovulation is not confirmed this cycle). */
  weightOv: number
  /** True when ovulation is confirmed in the current cycle (the blend is active). */
  confirmed: boolean
  /** Cycle-length model alone, absolute day number (for "why" / comparison UI). */
  lenStart: number
  /** Ovulation-based start, absolute day number, or null. */
  ovStart: number | null
  /** The three cycles after the next period. They follow the shown prediction, and their windows widen. */
  later: { s: number; w: number; ov: number; fertileFrom: number; fertileTo: number }[]
  /** Completed cycles used to judge the two predictors (feeds the on-device accuracy panel). */
  track: Track
  // --- Display-ready fields (whole days), used by the UI ---
  lastStart: number
  cycleDay: number
  periodLen: number
  nextStart: number
  rangeLo: number
  rangeHi: number
  daysUntil: number // never negative: once late, the forecast moves on
  /** Days past the original best guess, 0 when not late. */
  lateBy: number
  late: LateState
  ovulation: number
  ovulationConfirmed: boolean
  ovSource: OvSource | null
  fertileFrom: number
  fertileTo: number
  confidence: 'Learning' | 'High' | 'Medium' | 'Low'
  cyclesUsed: number
  avgCycle: number
  variability: number
  lutealLen: number
  lutealKnown: boolean
}

// Outcome cycles outside this length are missed logs / illness; analyze() already drops them from its mean.
const MIN_LEN = 15
const MAX_LEN = 60

/** Replay every completed cycle: what would the app have shown, and how wrong was it? */
function replay(st: number[], pl: number[], temps: Record<number, number>, lh: number[], prior: Prior): Track {
  let track = emptyTrack()
  // j = 0 is skipped on purpose: the first cycle has no earlier cycle to predict from, and the Phase 1 backtest never scored it either.
  for (let j = 1; j + 1 < st.length; j++) {
    const actual = st[j + 1] - st[j]
    if (actual < MIN_LEN || actual > MAX_LEN) continue
    const A = analyzeCore(st.slice(0, j + 1), pl.slice(0, j + 1), temps, st[j + 1] - 1, lh, prior)
    if (A.lenPred === undefined) continue
    const ovPred = A.ovPred ?? null
    track = recordOutcome(track, { actual, lenPred: A.lenPred, ovPred, shown: blend(A.lenPred, ovPred, track).pred })
  }
  return track
}

export function buildTrack(days: Days, prior: Prior = DEFAULT_PRIOR): Track {
  const { st, pl } = periodStarts(days)
  return replay(st, pl, tempsOf(days), lhOf(days), prior)
}

export function forecast(days: Days, today: number, prior: Prior = DEFAULT_PRIOR): Forecast | null {
  const { st, pl } = periodStarts(days)
  const temps = tempsOf(days)
  const lh = lhOf(days)
  const A = analyzeCore(st, pl, temps, today, lh, prior)
  if (A.last === undefined || A.lenPred === undefined || A.lenHw === undefined) return null
  const track = replay(st, pl, temps, lh, prior)
  const ovPred = A.ovPred ?? null
  const b = blend(A.lenPred, ovPred, track)
  const hw = halfWidth(A.lenHw, track)
  const original = A.last + Math.round(b.pred)
  const hwDays = Math.max(1, Math.round(hw))
  // Past the best guess with nothing logged: move the forecast on instead of showing a date that has gone.
  const overdue = today > original
  const cond = overdue ? conditionalStart(b.pred, hw, today - A.last) : null
  const nextStart = cond ? A.last + cond.pred : original
  const rangeLo = cond ? today : original - hwDays
  const rangeHi = cond ? Math.max(A.last + cond.hi, nextStart) : original + hwDays
  const confirmed = ovPred !== null
  const ov = confirmed ? (A.curOv as number) : original - A.lut
  const fw = confirmed ? 0 : Math.min(A.lenHw, 3) // fertile window widens while ovulation is only predicted
  return {
    lastStart: A.last,
    cycleDay: today - A.last + 1,
    periodLen: A.plen,
    nextStart,
    rangeLo,
    rangeHi,
    daysUntil: nextStart - today,
    lateBy: Math.max(0, today - original),
    late: lateState(today, original + hwDays),
    ovulation: ov,
    ovulationConfirmed: confirmed,
    ovSource: A.ovSource ?? null,
    fertileFrom: ov - 5 - fw,
    fertileTo: ov + 1 + fw,
    confidence: A.n < 2 ? 'Learning' : A.sd <= 2.5 ? 'High' : A.sd <= 4.5 ? 'Medium' : 'Low',
    cyclesUsed: A.n,
    avgCycle: A.mu,
    variability: A.sd,
    lutealLen: A.lut,
    lutealKnown: A.lutKnown,
    start: A.last + b.pred,
    halfWidth: hw,
    weightOv: b.weightOv,
    confirmed: ovPred !== null,
    lenStart: A.last + A.lenPred,
    ovStart: ovPred === null ? null : A.last + ovPred,
    later: [1, 2, 3].map((k) => {
      const s = nextStart + Math.round(A.mu * k)
      const ovk = s - A.lut
      return { s, w: Math.max(1, Math.round(1.28 * A.sd * Math.sqrt(k + 1))), ov: ovk, fertileFrom: ovk - 5 - 3, fertileTo: ovk + 1 + 3 }
    }),
    track,
  }
}
