import { useState, type FormEvent } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { loadLock, saveLock } from '../db'
import { checkPin, makeLock, PIN_RE } from '../lock'
import { fertileShown, type Profile } from '../profile'
import { AboutYou } from './AboutYou'

export function ProfileCard({ profile, year, onChange }: { profile: Profile; year: number; onChange: (p: Profile) => void }) {
  return (
    <section className="card">
      <h2>About you</h2>
      <AboutYou profile={profile} year={year} onChange={onChange} />
      <label className="switch"><span>Show fertile days</span>
        <input type="checkbox" role="switch" checked={fertileShown(profile, year)} onChange={(e) => onChange({ ...profile, showFertile: e.target.checked })} /><i aria-hidden="true" />
      </label>
      {profile.birthYear !== undefined && year - profile.birthYear < 18 && <p className="lbl">Off by default under 18, because ovulation is often irregular in the first years and an estimate could mislead.</p>}
    </section>
  )
}

export function LockCard() {
  const lock = useLiveQuery(loadLock, [])
  const [pin, setPin] = useState('')
  const [msg, setMsg] = useState<{ err: boolean; text: string } | null>(null)
  if (lock === undefined) return null
  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (!PIN_RE.test(pin)) return setMsg({ err: true, text: 'Use 4 to 8 digits.' })
    if (lock) {
      if (!(await checkPin(pin, lock))) return setMsg({ err: true, text: 'That is not the current passcode.' })
      await saveLock(null)
      setMsg({ err: false, text: 'Passcode removed.' })
    } else {
      await saveLock(await makeLock(pin))
      setMsg({ err: false, text: 'Passcode set. Cycle asks for it when you open the app.' })
    }
    setPin('')
  }
  return (
    <section className="card">
      <h2>Passcode</h2>
      <p>{lock ? 'Cycle asks for your passcode when it opens, and after a minute away.' : 'Keep other people who use this phone out of Cycle.'}</p>
      <form className="inline" onSubmit={submit}>
        <input type="password" inputMode="numeric" autoComplete="off" maxLength={8} aria-label={lock ? 'Current passcode' : 'New passcode, 4 to 8 digits'} placeholder={lock ? 'Current passcode' : '4 to 8 digits'} value={pin} onChange={(e) => { setPin(e.target.value); setMsg(null) }} />
        <button className="chip">{lock ? 'Remove passcode' : 'Set passcode'}</button>
      </form>
      {msg && <p role={msg.err ? 'alert' : 'status'} className={msg.err ? 'err' : 'lbl'}>{msg.text}</p>}
      <p className="lbl">It hides the app but does not encrypt the log on the phone. A forgotten passcode cannot be recovered, so keep a backup.</p>
    </section>
  )
}
