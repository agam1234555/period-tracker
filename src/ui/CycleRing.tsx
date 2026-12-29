import { useState, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react'
import { tap } from './haptics'
import { seedAt, type Seed } from './ringDays'

let bloomed = false // the opening motion plays once per visit, not on every return to Today

/** One seed per day of this cycle, laid out like a cut pomegranate. Tap a seed, or use the arrow keys, to read that day. */
export function CycleRing({ seeds, today, label, describe, children }: {
  seeds: Seed[]; today: number; label: string; describe: (s: Seed) => { date: string; line: string }; children: ReactNode
}) {
  const [picked, setPicked] = useState<number | null>(null)
  const [bloom] = useState(() => { const first = !bloomed; bloomed = true; return first })
  const n = seeds.length, now = Math.min(n - 1, Math.max(0, today - seeds[0].day))
  const sel = picked !== null && picked < n ? picked : null
  const shown = sel === null ? null : describe(seeds[sel])
  const width = Math.min(17, (2 * Math.PI * 122) / n - 2.5)

  const pick = (e: PointerEvent<SVGSVGElement>) => {
    const r = e.currentTarget.getBoundingClientRect(), k = 340 / r.width
    const i = seedAt((e.clientX - r.left - r.width / 2) * k, (e.clientY - r.top - r.height / 2) * k, n, 90)
    const next = i === now || i === sel ? null : i
    if (next !== sel) { tap(); setPicked(next) }
  }
  const onKey = (e: KeyboardEvent) => {
    const step = e.key === 'ArrowRight' || e.key === 'ArrowUp' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowDown' ? -1 : 0
    if (e.key === 'Escape') return setPicked(null)
    if (!step) return
    e.preventDefault()
    setPicked(((sel ?? now) + step + n) % n)
  }
  return (
    <div className="ring">
      <svg viewBox="-170 -170 340 340" className={bloom ? 'bloom' : undefined} role="slider" tabIndex={0} aria-label="Days of this cycle"
        aria-valuemin={1} aria-valuemax={n} aria-valuenow={(sel ?? now) + 1} aria-valuetext={shown ? `${shown.date}. ${shown.line}` : label} onClick={pick as never} onKeyDown={onKey}>
        {seeds.map((s, i) => {
          const len = i === now ? 46 : s.kind === 'period' ? 30 + 4 * s.flow : s.kind === 'plain' ? 24 : 32
          const w = width / 2, a = 104, b = a + len
          return (
            <g key={s.day} transform={`rotate(${(i * 360) / n})`}>
              <path className={`seed ${s.kind}${i === now ? ' now' : ''}${s.day > today ? ' ahead' : ''}${i === sel ? ' picked' : ''}`} style={bloom ? { animationDelay: `${i * 12}ms` } : undefined}
                d={`M0 ${-a} C${w * 0.7} ${-a - len * 0.2} ${w} ${-a - len * 0.5} ${w} ${-b + w} A${w} ${w} 0 0 0 ${-w} ${-b + w} C${-w} ${-a - len * 0.5} ${-w * 0.7} ${-a - len * 0.2} 0 ${-a}Z`} />
            </g>
          )
        })}
      </svg>
      <div className="ring-in">
        {shown ? <><span className="ring-top">{shown.date}</span><strong className="ring-mid">{shown.line}</strong><button className="link" onClick={() => setPicked(null)}>Back to today</button></> : children}
      </div>
    </div>
  )
}
