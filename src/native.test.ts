import { afterEach, describe, expect, it } from 'vitest'
import { isAndroidApp, saveFile } from './native'

const g = globalThis as { Capacitor?: unknown }
afterEach(() => { delete g.Capacitor })
describe('native bridge', () => {
  it('is off in a browser', () => expect(isAndroidApp()).toBe(false))
  it('passes the file to the app and reports a cancelled save', async () => {
    const seen: unknown[] = []
    g.Capacitor = { isNativePlatform: () => true, nativePromise: async (...a: unknown[]) => { seen.push(a); return { saved: false } } }
    expect(isAndroidApp()).toBe(true)
    expect(await saveFile('b.json', 'application/json', '{}')).toBe(false)
    expect(seen).toEqual([['Cycle', 'saveFile', { name: 'b.json', mime: 'application/json', text: '{}' }]])
  })
})
