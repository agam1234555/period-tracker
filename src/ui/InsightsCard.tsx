import type { Days } from '../engine/analyze'
import { MIN_TRACKED_CYCLES, PHASE_TEXT, symptomStrip, type Insights, type Phase } from '../insights'
import type { Mood } from '../symptoms'
import { MoodFace } from './MoodFace'

const MOOD_TITLE: Record<Phase, string> = { period: 'During your period', pre: 'Just before', rest: 'Rest of the cycle' }

export function InsightsCard({ insights: i, days }: { insights: Insights; days: Days }) {
  return (
    <section className="card patterns">
      <h2>Patterns</h2>
      {!i.ready ? (
        <p>Patterns appear once you’ve logged symptoms or mood in at least {MIN_TRACKED_CYCLES} completed cycles. So far: {i.trackedCycles} of {MIN_TRACKED_CYCLES}.</p>
      ) : (
        <>
          {i.symptoms.length === 0 ? <p>No clear symptom pattern yet. That’s normal early on; keep logging.</p> : (
            <>
              <p className="lbl">Where each symptom falls, from the start of one period to the start of the next.</p>
              <ul className="strips">
                {i.symptoms.map((s) => (
                  <li key={s.key}>
                    <strong>{s.label}</strong>
                    <span className="strip" aria-hidden="true">{symptomStrip(days, s.key).map((v, k) => <i key={k} className={v ? 'on' : ''} style={v ? { height: `${30 + 70 * v}%` } : undefined} />)}</span>
                    <span className="lbl">Mostly {PHASE_TEXT[s.phase]}, in {s.phaseCycles} of {i.trackedCycles} cycles</span>
                  </li>
                ))}
              </ul>
            </>
          )}
          {i.mood.length >= 2 && (
            <>
              <h3>Average mood</h3>
              <ul className="moodrow">
                {i.mood.map((m) => <li key={m.phase}><MoodFace value={Math.min(5, Math.max(1, Math.round(m.avg))) as Mood} /><strong>{m.avg.toFixed(1)} of 5</strong><span className="lbl">{MOOD_TITLE[m.phase]}</span></li>)}
              </ul>
            </>
          )}
        </>
      )}
      <small>Patterns in what you logged, not diagnoses. If symptoms are severe or new, talk to a clinician.</small>
    </section>
  )
}
