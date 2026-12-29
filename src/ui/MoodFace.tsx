/** The five moods as one drawn set, so they look the same on every phone. */
export function MoodFace({ value }: { value: 1 | 2 | 3 | 4 | 5 }) {
  const bend = (value - 3) * 3.6
  return (
    <svg viewBox="0 0 40 40" width="36" height="36" aria-hidden="true" className={`face f${value}`}>
      <circle cx="20" cy="20" r="17" />
      <path d={`M12.5 ${26 - bend * 0.45} Q20 ${26 + bend} 27.5 ${26 - bend * 0.45}`} />
      <path d="M14 16v1.5M26 16v1.5" />
    </svg>
  )
}
