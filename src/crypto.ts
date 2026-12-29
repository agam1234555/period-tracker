// Password-based encryption for backups and the passcode check. Uses the browser's own Web Crypto; no libraries.
const ITER = 600_000 // PBKDF2-HMAC-SHA256
const enc = new TextEncoder()

export const b64 = (u: Uint8Array): string => { let s = ''; for (const x of u) s += String.fromCharCode(x); return btoa(s) }
export const unb64 = (s: string): Uint8Array<ArrayBuffer> => Uint8Array.from(atob(s), (c) => c.charCodeAt(0))
export const randomBytes = (n: number): Uint8Array<ArrayBuffer> => crypto.getRandomValues(new Uint8Array(n))

const base = (secret: string, use: 'deriveKey' | 'deriveBits') => crypto.subtle.importKey('raw', enc.encode(secret.normalize('NFKC')), 'PBKDF2', false, [use])
const params = (salt: Uint8Array<ArrayBuffer>, iterations: number) => ({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations })

export async function hashSecret(secret: string, salt: Uint8Array<ArrayBuffer>, iterations = ITER): Promise<string> {
  return b64(new Uint8Array(await crypto.subtle.deriveBits(params(salt, iterations), await base(secret, 'deriveBits'), 256)))
}
const aesKey = async (secret: string, salt: Uint8Array<ArrayBuffer>, iterations: number) =>
  crypto.subtle.deriveKey(params(salt, iterations), await base(secret, 'deriveKey'), { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt'])

interface Locked { app: 'cycle'; encrypted: 1; iterations: number; salt: string; iv: string; data: string }

export async function encryptBackup(text: string, password: string): Promise<string> {
  const salt = randomBytes(16), iv = randomBytes(12)
  const data = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await aesKey(password, salt, ITER), enc.encode(text))
  const out: Locked = { app: 'cycle', encrypted: 1, iterations: ITER, salt: b64(salt), iv: b64(iv), data: b64(new Uint8Array(data)) }
  return JSON.stringify(out)
}

export function isEncryptedBackup(text: string): boolean {
  try { const r = JSON.parse(text); return r?.app === 'cycle' && r?.encrypted === 1 } catch { return false }
}

/** The original backup text, or null when the password is wrong or the file was changed. */
export async function decryptBackup(text: string, password: string): Promise<string | null> {
  try {
    const r = JSON.parse(text) as Locked
    if (!Number.isInteger(r.iterations) || r.iterations < 1 || r.iterations > 5_000_000) return null
    const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(r.iv) }, await aesKey(password, unb64(r.salt), r.iterations), unb64(r.data))
    return new TextDecoder().decode(plain)
  } catch { return null }
}
