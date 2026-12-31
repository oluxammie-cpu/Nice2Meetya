// Locks a person's words on their own phone. The key stays with them; the site only ever holds scrambled text.
const toB64 = buf => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
const fromB64 = str => Uint8Array.from(atob(str.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((str.length + 3) % 4)), c => c.charCodeAt(0))
const open = raw => crypto.subtle.importKey('raw', fromB64(raw), 'AES-GCM', false, ['encrypt', 'decrypt'])
export async function lock(words) {
  const key = toB64(crypto.getRandomValues(new Uint8Array(32))), iv = crypto.getRandomValues(new Uint8Array(12))
  return { key, iv: toB64(iv), cipher: toB64(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await open(key), new TextEncoder().encode(words))) }
}
export const unlock = async (key, cipher, iv) => new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: fromB64(iv) }, await open(key), fromB64(cipher)))
const name = token => `n2my_key_${token}`, held = {}
export const keepKey = (token, key) => { held[token] = key; try { localStorage.setItem(name(token), key) } catch { /* this visit only */ } }
export function findKey(token) {
  const m = window.location.hash.match(/k=([A-Za-z0-9_-]+)/)
  if (m) { keepKey(token, m[1]); return m[1] }
  try { return localStorage.getItem(name(token)) || held[token] || null } catch { return held[token] || null }
}
