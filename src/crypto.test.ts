import { describe, expect, it } from 'vitest'
import { exportBackup, validateBackup } from './backup'
import { decryptBackup, encryptBackup, isEncryptedBackup } from './crypto'
import { checkPin, makeLock, waitAfter } from './lock'

describe('protected backup', () => {
  it('round-trips days and profile, hides the content, and rejects a wrong password or a changed file', async () => {
    const plain = exportBackup({ '2026-01-01': { p: 1, s: ['cramps'] } }, new Date(0), { birthYear: 2011, usualCycle: 39 })
    const locked = await encryptBackup(plain, 'páss word')
    expect(isEncryptedBackup(locked)).toBe(true)
    expect(isEncryptedBackup(plain)).toBe(false)
    expect(locked).not.toContain('cramps')
    const r = validateBackup((await decryptBackup(locked, 'páss word'))!)
    expect(r).toMatchObject({ ok: true, profile: { birthYear: 2011, usualCycle: 39 }, days: { '2026-01-01': { p: 1 } } })
    expect(await decryptBackup(locked, 'wrong')).toBeNull()
    const o = JSON.parse(locked); o.data = (o.data[0] === 'A' ? 'B' : 'A') + o.data.slice(1)
    expect(await decryptBackup(JSON.stringify(o), 'páss word')).toBeNull()
  })
})
describe('passcode', () => {
  it('accepts only the right one and never stores it', async () => {
    const l = await makeLock('4821')
    expect(JSON.stringify(l)).not.toContain('4821')
    expect(await checkPin('4821', l)).toBe(true)
    expect(await checkPin('4822', l)).toBe(false)
  })
  it('slows down repeated guesses', () => { expect([4, 5, 6, 20].map(waitAfter)).toEqual([0, 5, 10, 300]) })
})
