import { useEffect, useState, type FormEvent } from 'react'
import { eraseEverything } from '../db'
import { checkPin, waitAfter, type LockRecord } from '../lock'

export function LockScreen({ lock, onOpen }: { lock: LockRecord; onOpen: () => void }) {
  const [pin, setPin] = useState('')
  const [wrong, setWrong] = useState(0)
  const [wait, setWait] = useState(0)
  const [forgot, setForgot] = useState(false)
  useEffect(() => {
    if (wait <= 0) return
    const t = setTimeout(() => setWait(wait - 1), 1000)
    return () => clearTimeout(t)
  }, [wait])
  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (await checkPin(pin, lock)) return onOpen()
    setPin('')
    setWrong(wrong + 1)
    setWait(waitAfter(wrong + 1))
  }
  return (
    <main className="lock">
      <h1>Cycle is locked</h1>
      <form onSubmit={submit}>
        <input autoFocus type="password" inputMode="numeric" autoComplete="off" maxLength={8} aria-label="Passcode" value={pin} disabled={wait > 0} onChange={(e) => setPin(e.target.value)} />
        <button className="primary" disabled={wait > 0 || pin.length < 4}>{wait > 0 ? `Try again in ${wait} s` : 'Open'}</button>
      </form>
      {wrong > 0 && <p role="alert" className="err">That passcode is not right.</p>}
      {!forgot ? <button className="link" onClick={() => setForgot(true)}>Forgot passcode</button> : (
        <div className="card">
          <p>The passcode cannot be recovered. You can erase everything on this device and then restore a backup.</p>
          <div className="stack">
            <button className="danger" onClick={async () => { await eraseEverything(); onOpen() }}>Erase everything</button>
            <button className="secondary" onClick={() => setForgot(false)}>Keep my data</button>
          </div>
        </div>
      )}
    </main>
  )
}
