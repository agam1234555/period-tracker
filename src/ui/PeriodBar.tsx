import { useState } from 'react'
import { isoDay, type Days } from '../engine/analyze'
import { toggleSymptom } from '../symptoms'
import { tap } from './haptics'
import { endPeriod, logStart, startPeriod, tooSoonAfter, type Change, type InProgress } from '../periodLogging'

const fmt = (n: number) => new Date(n * 864e5).toLocaleDateString(undefined, { month: 'short', day: 'numeric', timeZone: 'UTC' })

interface Props { days: Days; today: number; sel: number; ongoing: InProgress | null; onApply: (changes: Change[]) => void; onOtherDay?: () => void }

export function PeriodBar({ days, today, sel, ongoing, onApply, onOtherDay }: Props) {
  const [error, setError] = useState<string | null>(null)
  const [askDay, setAskDay] = useState<number | null>(null) // a start that looks too early, waiting for an answer
  const log = days[isoDay(sel)]

  const end = (day: number) => {
    tap(14)
    const r = endPeriod(days, day)
    if (!r.ok) return setError(r.error)
    setError(null)
    onApply(r.changes)
  }
  const start = () => {
    tap(14)
    setError(null)
    if (askDay !== sel && tooSoonAfter(days, sel) !== null) return setAskDay(sel)
    setAskDay(null)
    onApply(logStart(days, sel, today))
  }
  const spotting = () => {
    setAskDay(null)
    if (!log?.s?.includes('spotting')) onApply([{ date: isoDay(sel), next: { ...(log ?? {}), s: toggleSymptom(log?.s, 'spotting') } }])
  }

  if (ongoing) {
    const canEndSel = sel !== today && sel >= ongoing.start && sel < today
    return (
      <section className="pbar">
        <p className="lbl">
          {ongoing.expectedDays.length > 0
            ? `Outlined days are expected, not saved.`
            : `Past your usual ${ongoing.expectedLen} days. Tap below when it ends.`}
        </p>
        <div className="stack">
          <button className={ongoing.start === today ? 'secondary' : 'primary'} onClick={() => end(today)}>Period ended today</button>
          {canEndSel && <button className="secondary" onClick={() => end(sel)}>It ended on {fmt(sel)}</button>}
        </div>
        {onOtherDay && <button className="link other" onClick={onOtherDay}>Ended on another day?</button>}
        {error && <div role="alert" className="err">{error}</div>}
      </section>
    )
  }
  const future = sel > today
  const gap = askDay === sel ? tooSoonAfter(days, sel) : null
  if (gap !== null) return (
    <section className="card pbar">
      <p role="status">Your last period started only {gap} days earlier. Bleeding between periods is usually spotting, and logging it as a period would shift your forecast.</p>
      <div className="stack">
        <button className="primary" onClick={spotting}>Log as spotting</button>
        <button className="secondary" onClick={start}>It is a new period</button>
      </div>
    </section>
  )
  if (log?.p) return log.pe ? (
    <section className="pbar">
      <button className="secondary" onClick={() => { tap(14); onApply(startPeriod(days, sel)) }}>My period has not ended</button>
    </section>
  ) : null
  return (
    <section className="pbar">
      <button className="primary" disabled={future} onClick={start}>
        {sel === today ? 'Period started today' : `Period started ${fmt(sel)}`}
      </button>
      {onOtherDay && <button className="link other" onClick={onOtherDay}>Started on another day?</button>}
      {future && <p className="lbl">Pick today or an earlier day on the calendar.</p>}
      {error && <div role="alert" className="err">{error}</div>}
    </section>
  )
}
