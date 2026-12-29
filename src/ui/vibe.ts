// The one-line mood of the Today screen, and the colour block that goes with it. Pure.
import type { Forecast } from '../engine/forecast'

export type Vibe = 'none' | 'period' | 'soon' | 'late' | 'fertile' | 'chill'
export const SOON_DAYS = 5

export function vibeOf(f: Forecast | null, periodDay: number | null, today: number, showFertile: boolean): Vibe {
  if (!f) return 'none'
  if (periodDay !== null) return 'period'
  if (f.lateBy > 0) return 'late'
  if (f.daysUntil <= SOON_DAYS) return 'soon'
  if (showFertile && today >= f.fertileFrom && today <= f.fertileTo) return 'fertile'
  return 'chill'
}

export const VIBE_TEXT: Record<Vibe, string> = {
  none: 'Hey, let’s get started',
  period: 'Take it easy today',
  soon: 'Period loading',
  late: 'Running late, it happens',
  fertile: 'Fertile days right now',
  chill: 'You’re in the chill stretch',
}
