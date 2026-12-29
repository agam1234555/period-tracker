import { useId } from 'react'
import { ageOf, isTeen, AGE_MAX, AGE_MIN, limitsFor, priorFor, USUAL_MAX, USUAL_MIN, type Profile } from '../profile'

/** Birth year and usual cycle length. Used in first-run setup and in settings. */
export function AboutYou({ profile, year, onChange }: { profile: Profile; year: number; onChange: (p: Profile) => void }) {
  const id = useId()
  const age = ageOf(profile, year), lim = limitsFor(age, isTeen(profile, year))
  return (
    <div className="about">
      <label className="field" htmlFor={`${id}y`}><span>Birth year (optional)</span>
        <select id={`${id}y`} value={profile.birthYear ?? ''} onChange={(e) => onChange({ ...profile, birthYear: e.target.value ? Number(e.target.value) : undefined })}>
          <option value="">Prefer not to say</option>
          {Array.from({ length: AGE_MAX - AGE_MIN + 1 }, (_, i) => year - AGE_MIN - i).map((y) => <option key={y} value={y}>{y}</option>)}
        </select>
      </label>
      <label className="field" htmlFor={`${id}c`}><span>Usual cycle length (optional)</span>
        <select id={`${id}c`} value={profile.usualCycle ?? ''} onChange={(e) => onChange({ ...profile, usualCycle: e.target.value ? Number(e.target.value) : undefined })}>
          <option value="">I am not sure</option>
          {Array.from({ length: USUAL_MAX - USUAL_MIN + 1 }, (_, i) => USUAL_MIN + i).map((n) => <option key={n} value={n}>{n} days</option>)}
        </select>
      </label>
      <p className="lbl">
        {profile.usualCycle ? `Your first forecasts start from ${profile.usualCycle} days.`
          : age === null ? 'Cycles change with age, so this makes your first forecasts better.'
          : `At ${age}, forecasts start from an average of about ${Math.round(priorFor(profile, year).mu)} days.`}
        {age !== null && ` Anything from ${lim.min} to ${lim.max} days is usual at this age.`} Your own logs soon take over.
      </p>
    </div>
  )
}
