import type { Days } from '../engine/analyze'
import type { Forecast } from '../engine/forecast'
import type { InProgress } from '../periodLogging'
import { CycleRing } from './CycleRing'
import { forecastText } from './forecastText'

const fmt = (n: number) => new Date(n * 864e5).toLocaleDateString(undefined, { month: 'short', day: 'numeric', timeZone: 'UTC' })

interface Props { f: Forecast | null; days: Days; today: number; ongoing: InProgress | null; showFertile: boolean; onMissed: () => void }

export function ForecastCard({ f, days, today, ongoing, showFertile, onMissed }: Props) {
  if (!f) return <section className="empty"><p>Log the day your period starts and your forecast appears here.</p></section>
  const t = forecastText(f, fmt)
  return (
    <section className="hero">
      <CycleRing days={days} f={f} today={today} expected={ongoing?.expectedDays} showFertile={showFertile}
        label={`Day ${f.cycleDay} of this cycle. ${ongoing ? 'Period in progress.' : `Next period: ${t.headline}. ${t.range}`}`}>
        <span className="ring-top">{ongoing ? 'Period' : 'Next period'}</span>
        <strong className="ring-big">{ongoing ? `Day ${ongoing.dayNumber}` : t.headline}</strong>
        <span className="ring-sub">{ongoing ? `Usually ${ongoing.expectedLen} days` : t.range}</span>
      </CycleRing>
      {t.status && !ongoing && <p className="status">{t.status}</p>}
      {t.askMissed && !ongoing && <button className="secondary" onClick={onMissed}>Add a missed period</button>}
      <dl className="facts">
        <div><dt>Cycle day</dt><dd>{f.cycleDay}</dd></div>
        {t.best && <div><dt>Best guess</dt><dd>{t.best}</dd></div>}
        {showFertile && f.late === 'on-time' && <div><dt>Fertile window</dt><dd>{t.fertile}</dd></div>}
      </dl>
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
