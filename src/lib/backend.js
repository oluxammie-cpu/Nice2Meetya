// Practice mode: on when no backend is configured, or forced with VITE_REG_MOCK=1
const url = import.meta.env.VITE_SUPABASE_URL, key = import.meta.env.VITE_SUPABASE_ANON_KEY
export const PRACTICE = import.meta.env.VITE_REG_MOCK === '1' || !url

// Practice on the real site: a host's own space with made-up guests, at /practice. No money moves and no message leaves.
const path = window.location.pathname
export const REHEARSAL = !PRACTICE && (/^\/practice(\/|$)/.test(path) || /^\/(me|room|crew)\/practice-/.test(path))
export const PRETEND = PRACTICE || REHEARSAL
export const HOST = REHEARSAL ? '/practice' : '/host'

// The functions run beside the database, in Ireland. Left alone they run near the visitor and cross the sea for every lookup.
const REGION = 'eu-west-1'
export async function invoke(fn, body, jwt = '') {
  let r
  try {
    r = await fetch(`${url}/functions/v1/${fn}?forceFunctionRegion=${REGION}${REHEARSAL ? '&practice=1' : ''}`, { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: key, ...(jwt ? { Authorization: `Bearer ${jwt}` } : {}) }, body: JSON.stringify(body) })
  } catch { throw new Error('Connection problem. Try again.') }
  const data = await r.json().catch(() => null)
  if (r.ok && data) return data
  if (r.status === 401 && jwt) window.dispatchEvent(new Event('not-a-host'))
  throw new Error(data?.error || 'Connection problem. Try again.')
}
