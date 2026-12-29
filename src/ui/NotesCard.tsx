import type { Note } from '../notes'

export function NotesCard({ notes }: { notes: Note[] }) {
  if (!notes.length) return null
  return (
    <section className="card note">
      <h2>Worth mentioning to a doctor</h2>
      <ul className="ins">{notes.map((n) => <li key={n.key}>{n.text}</li>)}</ul>
      <small>This compares your log with published ranges. It is not a diagnosis, and there is often a simple reason.</small>
    </section>
  )
}
