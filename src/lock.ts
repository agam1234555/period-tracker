// Passcode lock. It keeps other people who pick up the phone out of the app. It does NOT encrypt the stored log,
// so someone with technical access to an unlocked phone could still read it. The settings screen says so.
import { b64, hashSecret, randomBytes, unb64 } from './crypto'

export interface LockRecord { salt: string; hash: string }
export const PIN_RE = /^\d{4,8}$/
export const RELOCK_MS = 60_000 // away for a minute or longer: ask again

export async function makeLock(pin: string): Promise<LockRecord> {
  const salt = randomBytes(16)
  return { salt: b64(salt), hash: await hashSecret(pin, salt) }
}
export const checkPin = async (pin: string, l: LockRecord): Promise<boolean> => (await hashSecret(pin, unb64(l.salt))) === l.hash
/** Seconds to wait after repeated wrong tries: none for the first 4, then 5, 10, 20 ... up to 5 minutes. */
export const waitAfter = (wrong: number): number => (wrong < 5 ? 0 : Math.min(300, 5 * 2 ** (wrong - 5)))
