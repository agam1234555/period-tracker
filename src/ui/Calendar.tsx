import type { DayRecord, Days } from '../engine/analyze'
import { isoDay } from '../engine/analyze'
import { useRef } from 'react'
import { dayAriaLabel, dayMarks } from './dayMarks'
import { swipeMonth } from './swipe'
import type { Forecast } from '../engine/forecast'

export interface View { y: number; m: number }
const MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December']

interface Props { view: View; days: Days; f: Forecast | null; today: number; sel: number; expected?: number[]; showFertile: boolean; onSel: (d: number) => void; onView: (v: View) => void }

export function Calendar({ view, days, f, today, sel, expected, showFertile, onSel, onView }: Props) {
  const first = Date.UTC(view.y, view.m, 1) / 864e5
  const dim = new Date(Date.UTC(view.y, view.m + 1, 0)).getUTCDate()
  const lead = (new Date(first * 864e5).getUTCDay() + 6) % 7 // Monday first
  const cells: (number | null)[] = [...Array(lead).fill(null), ...Array.from({ length: dim }, (_, i) => first + i)]
  const step = (d: number) => { const t = new Date(Date.UTC(view.y, view.m + d, 1)); onView({ y: t.getUTCFullYear(), m: t.getUTCMonth() }) }

  const thisMonth = today >= first && today < first + dim
  const live = f && f.late !== 'paused' ? f : null
  const inRange = (n: number) => !!live && n >= live.rangeLo && n <= live.rangeHi && n >= today
  const inLater = (n: number) => !!live && live.later.some((c) => n >= c.s && n < c.s + live.periodLen)
  const isFertile = (n: number) => showFertile && !!f && ((n >= f.fertileFrom && n <= f.fertileTo) || (!!live && live.later.some((c) => n >= c.ov - 5 && n <= c.ov + 1)))
  const isOv = (n: number) => showFertile && !!f && n === f.ovulation

  const touch = useRef<{ x: number; y: number } | null>(null)

  const cls = (n: number) => {
    const r: DayRecord | undefined = days[isoDay(n)]
    const c = ['day']
    if (r?.p) { c.push('period'); const fl = dayMarks(r).flow; if (fl) c.push('fl' + fl) }
    else if (expected?.includes(n)) c.push('exp')
    else if (inRange(n)) c.push('predicted')
    else if (inLater(n)) c.push('predicted', 'later')
    else if (isFertile(n)) c.push('fertile')
    if (isOv(n)) c.push('ov')
    if (n === today) c.push('today')
    if (n === sel) c.push('sel')
    return c.join(' ')
  }

  const label = (n: number) => dayAriaLabel(
    new Date(n * 864e5).toLocaleDateString(undefined, { month: 'long', day: 'numeric', timeZone: 'UTC' }),
    days[isoDay(n)],
    {
      today: n === today,
      expected: !!expected?.includes(n),
      predicted: inRange(n) || inLater(n),
      fertile: isFertile(n),
      ovulation: isOv(n),
    },
  )

  return (
    <section className="cal">
      <div className="nav">
        <button className="link" onClick={() => step(-1)} aria-label="Previous month">‹</button>
        <strong aria-live="polite">{MONTHS[view.m]} {view.y}</strong>
        <button className="link" onClick={() => step(1)} aria-label="Next month">›</button>
      </div>
      {!thisMonth && <button className="link back" onClick={() => { const t = new Date(today * 864e5); onView({ y: t.getUTCFullYear(), m: t.getUTCMonth() }) }}>Go to this month</button>}
      <div className="grid" key={first}
        onTouchStart={(e) => { const t = e.touches[0]; touch.current = { x: t.clientX, y: t.clientY } }}
        onTouchEnd={(e) => {
          const s0 = touch.current; touch.current = null
          if (!s0) return
          const t = e.changedTouches[0]
          const dir = swipeMonth(t.clientX - s0.x, t.clientY - s0.y)
          if (dir) step(dir)
        }}>
        {['M','T','W','T','F','S','S'].map((d, i) => <div key={i} className="lbl dow">{d}</div>)}
        {cells.map((n, i) => n === null ? <div key={i} /> : (
          <button key={i} className={cls(n)} onClick={() => onSel(n)} aria-pressed={n === sel} aria-label={label(n)}>
            {new Date(n * 864e5).getUTCDate()}
            {(() => {
              const m = dayMarks(days[isoDay(n)])
              return (m.symptoms > 0 || m.mood || m.temp) && (
                <span className="marks" aria-hidden="true">
                  {m.symptoms > 0 && <i className="mk s" />}
                  {m.mood && <i className="mk m" />}
                  {m.temp && <i className="mk t" />}
                </span>
              )
            })()}
          </button>
        ))}
      </div>
      <div className="lbl legend">
        <span className="lg-item"><i className="sw period" />Period</span>
        <span className="lg-item"><i className="sw exp" />Expected</span>
        <span className="lg-item"><i className="sw predicted" />Predicted</span>
        {showFertile && <span className="lg-item"><i className="sw fertile" />Fertile</span>}
        {showFertile && <span className="lg-item"><i className="sw ov" />Ovulation</span>}
      </div>
      <div className="lbl legend">
        <span className="lg-item"><i className="mk s" />Symptoms</span>
        <span className="lg-item"><i className="mk m" />Mood</span>
        <span className="lg-item"><i className="mk t" />Temperature</span>
      </div>
      {live && view.y * 12 + view.m > new Date(live.nextStart * 864e5).getUTCFullYear() * 12 + new Date(live.nextStart * 864e5).getUTCMonth() && (
        <p className="lbl">Later months are rougher: starts can be {live.later[0].w} to {live.later[2].w} days either side.</p>
      )}
    </section>
  )
}
