import { useEffect, useRef, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { backupStatus } from '../backupReminder'
import { backupFilename, exportBackup, validateBackup, type BackupSummary } from '../backup'
import { decryptBackup, encryptBackup, isEncryptedBackup } from '../crypto'
import { isAndroidApp, saveFile } from '../native'
import type { Profile } from '../profile'
import { db, getLastBackupAt, loadDays, loadProfile, replaceAllDays, setLastBackupAt } from '../db'
import type { Days } from '../engine/analyze'

type Pending = { days: Days; profile?: Profile; summary: BackupSummary; currentCount: number }

export function BackupPanel({ onRestored }: { onRestored: () => void }) {
  const fileRef = useRef<HTMLInputElement>(null)
  const [pending, setPending] = useState<Pending | null>(null)
  const [password, setPassword] = useState('') // optional, for the next download
  const [locked, setLocked] = useState<string | null>(null) // a protected file waiting for its password
  const [unlock, setUnlock] = useState('')
  const [msg, setMsg] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null)

  // The clock lives in state (refreshed when the app returns to the foreground) so rendering stays pure.
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const onVisible = () => { if (document.visibilityState === 'visible') setNow(new Date()) }
    document.addEventListener('visibilitychange', onVisible)
    return () => document.removeEventListener('visibilitychange', onVisible)
  }, [])
  // undefined while loading (no nudge flash), null = never backed up
  const lastBackupAt = useLiveQuery(getLastBackupAt, [])
  const dayCount = useLiveQuery(() => db.days.count(), [])
  const status = lastBackupAt === undefined || dayCount === undefined ? null : backupStatus(lastBackupAt, dayCount, now)

  const download = async () => {
    const now = new Date()
    const plain = exportBackup(await loadDays(), now, await loadProfile())
    const text = password ? await encryptBackup(plain, password) : plain
    if (isAndroidApp()) {
      try { if (!(await saveFile(backupFilename(now), 'application/json', text))) return setMsg(null) }
      catch { return setMsg({ kind: 'err', text: 'The backup could not be saved there. Try another folder.' }) }
    } else {
      const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }))
      const a = document.createElement('a')
      a.href = url
      a.download = backupFilename(now)
      a.click()
      setTimeout(() => URL.revokeObjectURL(url), 1000)
    }
    await setLastBackupAt(now.toISOString())
    setMsg({ kind: 'ok', text: password ? 'Protected backup downloaded. It cannot be opened without that password.' : 'Backup downloaded. Anyone who has the file can read it, so keep it somewhere private.' })
    setPassword('')
  }

  const choose = async (file: File | undefined) => {
    setMsg(null)
    setPending(null)
    setLocked(null)
    if (!file) return
    const text = await file.text()
    if (fileRef.current) fileRef.current.value = '' // allow choosing the same file again
    if (isEncryptedBackup(text)) return setLocked(text)
    await review(text)
  }

  const open = async () => {
    const text = locked && (await decryptBackup(locked, unlock))
    if (!text) return setMsg({ kind: 'err', text: 'That password does not open this file.' })
    setLocked(null)
    setUnlock('')
    setMsg(null)
    await review(text)
  }

  const review = async (text: string) => {
    const r = validateBackup(text)
    if (!r.ok) return setMsg({ kind: 'err', text: r.error })
    setPending({ days: r.days, profile: r.profile, summary: r.summary, currentCount: Object.keys(await loadDays()).length })
  }

  const confirm = async () => {
    if (!pending) return
    try {
      await replaceAllDays(pending.days, pending.profile)
      onRestored()
      setMsg({ kind: 'ok', text: `Restored ${pending.summary.count} days.` })
    } catch {
      setMsg({ kind: 'err', text: 'Restore failed. Your existing data was not changed.' })
    }
    setPending(null)
  }

  return (
    <section className="card">
      <h2>Backup</h2>
      {status && <p className="lbl">{status.label}</p>}
      {status?.nudge && <div role="status" className="warn">Your data lives only on this device. Download a backup so a lost or reset phone doesn’t erase your history.</div>}
      <label className="field"><span>Password for the file (recommended)</span>
        <input type="password" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} />
      </label>
      <div className="row">
        <button className="chip" onClick={download}>Download backup</button>
        <button className="chip" onClick={() => fileRef.current?.click()}>Restore from file…</button>
        <input ref={fileRef} type="file" accept="application/json,.json" hidden onChange={(e) => choose(e.target.files?.[0])} />
      </div>
      {locked && (
        <form className="inline" onSubmit={(e) => { e.preventDefault(); void open() }}>
          <input type="password" autoComplete="off" autoFocus aria-label="Password for this backup" placeholder="Password for this backup" value={unlock} onChange={(e) => setUnlock(e.target.value)} />
          <button className="chip on">Open backup</button>
        </form>
      )}
      {pending && (
        <div role="alertdialog" aria-label="Confirm restore">
          <p>
            Replace the <strong>{pending.currentCount}</strong> days on this device with <strong>{pending.summary.count}</strong> days from the backup
            ({pending.summary.first} to {pending.summary.last})? Current data will be lost and this can’t be undone.
          </p>
          <div className="row">
            <button className="chip on" onClick={confirm}>Replace</button>
            <button className="chip" onClick={() => setPending(null)}>Cancel</button>
          </div>
        </div>
      )}
      {msg && <div role={msg.kind === 'err' ? 'alert' : 'status'} className={msg.kind === 'err' ? 'err' : 'lbl'}>{msg.text}</div>}
    </section>
  )
}
