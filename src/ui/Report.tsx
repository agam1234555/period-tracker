import { useState } from 'react'
import { printPage } from '../native'
import { reportText, type ReportData } from '../report'

export function Report({ r, onClose }: { r: ReportData; onClose: () => void }) {
  const [copied, setCopied] = useState<boolean | null>(null)
  const copy = async () => { try { await navigator.clipboard.writeText(reportText(r)); setCopied(true) } catch { setCopied(false) } }
  return (
    <section className="report">
      <div className="row noprint">
        <button className="chip" onClick={onClose}>Back to insights</button>
        <button className="chip on" onClick={printPage}>Print or save as PDF</button>
        <button className="chip" onClick={copy}>{copied ? 'Copied' : 'Copy as text'}</button>
      </div>
      {copied === false && <p role="alert" className="err noprint">Copying is blocked here. Use print instead.</p>}
      <h2>Cycle summary</h2>
      <p>Made on {r.made}{r.age !== null && `, age about ${r.age}`}</p>
      <dl>{r.facts.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
      {r.notes.length > 0 && <><h3>Worth mentioning</h3><ul>{r.notes.map((n) => <li key={n}>{n}</li>)}</ul></>}
      {r.cycles.length > 0 && (
        <table>
          <caption>Recent cycles</caption>
          <thead><tr><th scope="col">Period started</th><th scope="col">Ended</th><th scope="col">Cycle</th></tr></thead>
          <tbody>{r.cycles.map((c) => <tr key={c.start}><td>{c.start}</td><td>{c.end}</td><td>{c.length}</td></tr>)}</tbody>
        </table>
      )}
      {r.symptoms.length > 0 && <><h3>Symptom patterns</h3><ul>{r.symptoms.map((n) => <li key={n}>{n}</li>)}</ul></>}
      <small>Self-logged in the Cycle app. Not a diagnosis.</small>
    </section>
  )
}
