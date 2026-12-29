import { useEffect, useRef } from 'react'

/** What Back should do when the browser lands on history level `target` while the app is `depth` levels in. */
export const backSteps = (target: number, depth: number): number => Math.max(0, depth - target)

const level = () => Number((history.state as { cycle?: number } | null)?.cycle ?? 0)

/**
 * Makes the phone's Back button or gesture step out of the app one level at a time instead of closing it.
 * `depth` is how many levels in the person is (0 on Today). One history entry is kept per level.
 */
export function useBack(depth: number, onBack: () => void) {
  const now = useRef({ depth, onBack })
  useEffect(() => { now.current = { depth, onBack } })
  useEffect(() => {
    if (level() > 0) history.replaceState({ cycle: 0 }, '') // reloaded while inside a tab: the app starts on Today
    const onPop = () => {
      const { depth: d, onBack: back } = now.current
      if (backSteps(level(), d)) back()
      else if (level() > d) history.go(d - level()) // Forward has nothing to show
    }
    addEventListener('popstate', onPop)
    return () => removeEventListener('popstate', onPop)
  }, [])
  useEffect(() => {
    const at = level()
    for (let i = at + 1; i <= depth; i++) history.pushState({ cycle: i }, '')
    if (at > depth) history.go(depth - at)
  }, [depth])
}
