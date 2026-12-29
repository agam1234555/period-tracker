import { isoDay, type Days } from '../engine/analyze'
import type { Forecast } from '../engine/forecast'
import type { ReactNode } from 'react'

const MAX_SEEDS = 75
/** One seed per day of this cycle, laid out like a cut pomegranate. Heavier flow and today reach further out. */
export function CycleRing({ days, f, today, expected, showFertile, label, children }: {
  days: Days; f: Forecast; today: number; expected?: number[]; showFertile: boolean; label: string; children: ReactNode
}) {
  const end = f.late === 'paused' ? today : Math.max(f.rangeHi, today)
  const n = Math.min(MAX_SEEDS, end - f.lastStart + 1)
  const width = Math.min(17, (2 * Math.PI * 122) / n - 2.5)
  return (
    <div className="ring">
      <svg viewBox="-170 -170 340 340" role="img" aria-label={label}>
        {Array.from({ length: n }, (_, i) => {
          const d = f.lastStart + i, r = days[isoDay(d)]
          const isToday = d === today
          const kind = r?.p ? 'period'
            : expected?.includes(d) ? 'exp'
            : f.late !== 'paused' && d >= f.rangeLo && d >= today ? 'predicted'
            : showFertile && d >= f.fertileFrom && d <= f.fertileTo ? 'fertile' : 'plain'
          const len = isToday ? 46 : r?.p ? 30 + 4 * (r.f ?? 2) : kind === 'plain' ? 24 : 32
          const w = width / 2, a = 104, b = a + len
          return (
            <path key={d} className={`seed ${kind}${isToday ? ' now' : ''}${d > today ? ' ahead' : ''}`} transform={`rotate(${(i * 360) / n})`}
              d={`M0 ${-a} C${w * 0.7} ${-a - len * 0.2} ${w} ${-a - len * 0.5} ${w} ${-b + w} A${w} ${w} 0 0 0 ${-w} ${-b + w} C${-w} ${-a - len * 0.5} ${-w * 0.7} ${-a - len * 0.2} 0 ${-a}Z`} />
          )
        })}
      </svg>
      <div className="ring-in">{children}</div>
    </div>
  )
}
