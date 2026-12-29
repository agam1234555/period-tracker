import { useSyncExternalStore } from 'react'
const q = typeof matchMedia === 'undefined' ? null : matchMedia('(min-width: 900px)')
/** True on computer-sized screens, where the day editor sits beside the calendar instead of in a sheet. */
export const useWide = (): boolean => useSyncExternalStore((cb) => { q?.addEventListener('change', cb); return () => q?.removeEventListener('change', cb) }, () => q?.matches ?? false)
