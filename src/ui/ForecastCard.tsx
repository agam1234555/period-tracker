import type { Days } from '../engine/analyze'
import type { Forecast } from '../engine/forecast'
import type { InProgress } from '../periodLogging'
import { CycleRing } from './CycleRing'
import { forecastText } from './forecastText'
import { ringSeeds } from './ringDays'

const fmt = (n: number) => new Date(n * 864e5).toLocaleDateString(undefined, { month: 'short', day: 'numeric', timeZone: 'UTC' })
const fmtDay = (n: number) => new Date(n * 864e5).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric', timeZone: 'UTC' })

interface Props { f: Forecast | null; days: Days; today: number; ongoing: InProgress | null; showFertile: boolean; expect: string | null; lastPeriod: string | null; onMissed: () => void }

export function ForecastCard({ f, days, today, ongoing, showFertile, expect, lastPeriod, onMissed }: Props) {
  if (!f) return <section className="hero empty"><p>Log the day your period starts and your forecast appears here.</p></section>
  const t = forecastText(f, fmt)
  return (
    <section className="hero">
      <CycleRing seeds={ringSeeds(days, f, today, ongoing?.expectedDays ?? [], showFertile)} today={today}
        describe={(s) => ({ date: `${fmtDay(s.day)}, day ${s.day - f.lastStart + 1}`, line: s.text })}
        label={`Today, day ${f.cycleDay} of this cycle. ${ongoing ? 'Period in progress.' : `Next period: ${t.headline}. ${t.range}`}`}>
        <span className="ring-top">{ongoing ? 'Period' : 'Next period'}</span>
        <strong className="ring-big">{ongoing ? `Day ${ongoing.dayNumber}` : t.headline}</strong>
        <span className="ring-sub">{ongoing ? `Usually ${ongoing.expectedLen} days` : t.range}</span>
      </CycleRing>
      {t.status && !ongoing && <p className="status">{t.status}</p>}
      {t.askMissed && !ongoing && <button className="secondary" onClick={onMissed}>Add a missed period</button>}
      <dl className="facts">
        <div><dt>Cycle day</dt><dd>{f.cycleDay}</dd></div>
        {lastPeriod && !ongoing && <div><dt>Last period</dt><dd>{lastPeriod}</dd></div>}
        {t.best && <div><dt>Best guess</dt><dd>{t.best}</dd></div>}
        {showFertile && f.late === 'on-time' && <div><dt>Fertile window</dt><dd>{t.fertile}</dd></div>}
      </dl>
      {expect && <p className="expect">{expect}</p>}
      <details className="fold why">
        <summary><span>How this was worked out</span></summary>
        <p>{t.cycleLine}</p>
        {showFertile && <p>{t.ovulation}.</p>}
        {showFertile && t.fertileNote && <p>{t.fertileNote}</p>}
        {t.blendNote && <p>{t.blendNote}</p>}
        <p>The date range is built to be right about 8 times in 10.</p>
      </details>
      <small>An estimate, not contraception or medical advice.</small>
    </section>
  )
}
