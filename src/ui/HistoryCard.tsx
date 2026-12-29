import { useState } from 'react'
import { MAX_CYCLE, MIN_CYCLE, type CycleRow, type History } from '../history'

const fmt = (n: number) => new Date(n * 864e5).toLocaleDateString(undefined, { month: 'short', day: 'numeric', timeZone: 'UTC' })
const SHOW = 8

const note = (r: CycleRow): string | null =>
  r.tag?.kind === 'longer' ? `${r.tag.days} days longer than your usual`
    : r.tag?.kind === 'shorter' ? `${r.tag.days} days shorter than your usual`
    : r.tag?.kind === 'gap' ? 'Not counted, usually a missed entry' : null

export function HistoryCard({ history: h }: { history: History }) {
  const [all, setAll] = useState(false)
  if (h.rows.length === 0) return <section className="card hist"><h2>Your cycles</h2><p>Log a period to start your history.</p></section>
  const shown = all ? h.rows : h.rows.slice(0, SHOW)
  const len = (r: CycleRow) => r.length ?? r.dayNumber ?? 1
  const top = Math.max(35, ...shown.filter((r) => r.counted || r.inProgress).map(len))
  const pct = (n: number) => `${Math.min(100, (n / top) * 100)}%`
  return (
    <section className="card hist">
      <h2>Your cycles</h2>
      {h.counted === 0 ? <p>Your first completed cycle will appear after your next period starts.</p> : (
        <dl className="stats">
          <div><dd>{Math.round(h.avgCycle as number)}</dd><dt>days, average cycle</dt></div>
          <div><dd>{h.shortest === h.longest ? h.shortest : `${h.shortest} to ${h.longest}`}</dd><dt>days, shortest to longest</dt></div>
          <div><dd>{h.avgPeriod === null ? '–' : Math.round(h.avgPeriod)}</dd><dt>days, average period</dt></div>
        </dl>
      )}
      <ul className="lanes">
        {shown.map((r) => (
          <li key={r.start} className={r.counted || r.inProgress ? '' : 'dim'}>
            <span className="when">{fmt(r.start)}</span>
            <span className="lane" aria-hidden="true"><i className={r.inProgress ? 'now' : ''} style={{ width: pct(len(r)) }}><b style={{ width: `${Math.min(100, (r.periodLen / len(r)) * 100)}%` }} /></i></span>
            <span className="len">{r.inProgress ? `day ${r.dayNumber}` : `${r.length} days`}<span className="sr">, period {r.periodLen} days</span></span>
            {note(r) && <span className="lbl tag">{note(r)}</span>}
          </li>
        ))}
      </ul>
      {h.rows.length > SHOW && <button className="link" onClick={() => setAll(!all)}>{all ? 'Show fewer' : `Show all ${h.rows.length}`}</button>}
      <small>The pink part is your period. Cycles under {MIN_CYCLE} or over {MAX_CYCLE} days are not counted in the averages.</small>
    </section>
  )
}
