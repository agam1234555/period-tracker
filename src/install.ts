/** The browser's own install prompt (Chrome, Edge and Samsung Internet), kept until the person taps Install. */
interface InstallEvent extends Event { prompt: () => Promise<{ outcome: 'accepted' | 'dismissed' }> }
let saved: InstallEvent | null = null
const listeners = new Set<() => void>()
const set = (e: InstallEvent | null) => { saved = e; listeners.forEach((l) => l()) }

export function listenForInstall() {
  addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); set(e as InstallEvent) })
  addEventListener('appinstalled', () => set(null))
}
export const canInstall = () => saved !== null
export const onInstallChange = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l) } }
export async function install() { const e = saved; set(null); await e?.prompt() } // a prompt can be used once

/** Running inside the Android app (the APK) rather than a browser. */
export const isAndroidApp = (): boolean => (globalThis as { Capacitor?: { isNativePlatform?: () => boolean } }).Capacitor?.isNativePlatform?.() ?? false
