import { MOODS, SYMPTOMS, toggleSymptom, type Mood } from '../symptoms'
import { Chip } from './Chip'
import { tap } from './haptics'
import { MoodFace } from './MoodFace'

interface Props {
  symptoms: readonly string[] | undefined
  mood: Mood | undefined
  disabled?: boolean
  onSymptoms: (next: string[]) => void
  onMood: (next: Mood | undefined) => void
}

export function SymptomPicker({ symptoms, mood, disabled, onSymptoms, onMood }: Props) {
  const has = new Set(symptoms)
  return (
    <div className="picker">
      <h2 className="sub" id="mood-h">Mood</h2>
      <div className="moods" role="group" aria-labelledby="mood-h">
        {MOODS.map((m) => (
          <button key={m.value} type="button" className="mood" aria-pressed={mood === m.value} disabled={disabled} onClick={() => { tap(); onMood(mood === m.value ? undefined : m.value) }}>
            <MoodFace value={m.value} /><span>{m.label}</span>
          </button>
        ))}
      </div>
      <h2 className="sub" id="sym-h">Symptoms</h2>
      <div className="group" role="group" aria-labelledby="sym-h">
        {SYMPTOMS.map((s) => <Chip key={s.key} on={has.has(s.key)} disabled={disabled} onClick={() => onSymptoms(toggleSymptom(symptoms, s.key))}>{s.label}</Chip>)}
      </div>
    </div>
  )
}
