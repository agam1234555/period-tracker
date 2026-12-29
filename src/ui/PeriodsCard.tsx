import { useState } from 'react'
import { periodSpan, type PeriodEntry } from '../periods'

const SHOW = 5
const FLOW = ['flow not logged', 'light', 'medium', 'heavy']
const ago = (n: number) => (n === 0 ? 'today' : n === 1 ? 'yesterday' : `${n} days ago`)

function Flow({ p }: { p: PeriodEntry }) {
  return <span className="flow" role="img" aria-label={`Flow by day: ${p.flow.map((f) => FLOW[f]).join(', ')}`}>{p.flow.map((f, i) => <i key={i} className={`q${f}`} />)}</span>
}

export function PeriodsCard({ periods, today, onOpen }: { periods: PeriodEntry[]; today: number; onOpen: (day: number) => void }) {
  const [all, setAll] = useState(false)
  if (!periods.length) return null
  const year = new Date(today * 864e5).getUTCFullYear()
  const fmt = (n: number) => {
    const d = new Date(n * 864e5)
    return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', ...(d.getUTCFullYear() === year ? {} : { year: 'numeric' }), timeZone: 'UTC' })
  }
  const long = (n: number) => new Date(n * 864e5).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric', timeZone: 'UTC' })
  const [last, ...rest] = periods
  const shown = all ? rest : rest.slice(0, SHOW)
  const size = (p: PeriodEntry) => `${p.length} day${p.length === 1 ? '' : 's'}`
  return (
    <section className="periods">
      <div className="lastp">
        <h2>{last.open ? 'This period' : 'Last period'}</h2>
        <dl>
          <div><dt>Started</dt><dd>{long(last.start)}</dd></div>
          <div><dt>Ended</dt><dd>{last.open ? 'Still going' : long(last.end)}</dd></div>
        </dl>
        <Flow p={last} />
        <p>{last.open ? `Day ${today - last.start + 1} today.` : `${size(last)} long, ended ${ago(today - last.end)}.`}{last.symptoms.length > 0 && ` You logged ${last.symptoms.join(', ').toLowerCase()}.`}</p>
        <button className="link" onClick={() => onOpen(last.start)}>See or edit in calendar</button>
      </div>
      {rest.length > 0 && (
        <div className="card">
          <h2>Earlier periods</h2>
          <ul>
            {shown.map((p) => (
              <li key={p.start}>
                <button onClick={() => onOpen(p.start)}>
                  <strong>{periodSpan(p, fmt)}</strong><span className="n">{size(p)}</span>
                  <Flow p={p} />
                  {p.symptoms.length > 0 && <span className="lbl">{p.symptoms.join(', ')}</span>}
                </button>
              </li>
            ))}
          </ul>
          {rest.length > SHOW && <button className="link" onClick={() => setAll(!all)}>{all ? 'Show fewer' : `Show all ${rest.length}`}</button>}
          <small>Bigger drops mean heavier flow. Tap a period to open it in the calendar.</small>
        </div>
      )}
    </section>
  )
}
