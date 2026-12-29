/**
 * The few things a web page cannot do inside the Android app: save a file, print, and tap feedback.
 * They are answered by android/app/src/main/java/com/agam/cycletracker/CyclePlugin.java. In a browser `inApp` is false and none of this runs.
 */
interface Bridge { isNativePlatform?: () => boolean; nativePromise?: (plugin: string, method: string, options?: object) => Promise<unknown> }
const bridge = () => (globalThis as { Capacitor?: Bridge }).Capacitor

export const isAndroidApp = (): boolean => bridge()?.isNativePlatform?.() ?? false
const call = (method: string, options: object = {}) => bridge()!.nativePromise!('Cycle', method, options)

/** Asks where to save, then writes the file. False when the person backs out. */
export async function saveFile(name: string, mime: string, text: string): Promise<boolean> {
  return ((await call('saveFile', { name, mime, text })) as { saved: boolean }).saved
}
export const printPage = (): void => { if (isAndroidApp()) void call('print', { title: 'Cycle summary' }); else window.print() }
export const haptic = (): void => { call('haptic').catch(() => {}) }
