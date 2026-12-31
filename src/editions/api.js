import { PRACTICE, invoke } from '../lib/backend.js'
const pause = () => new Promise(r => setTimeout(r, 150))
async function practice(who, body) {
  const [core, db] = await Promise.all([import('../../supabase/functions/_shared/editions_core.ts'), import('../practice/db.js')])
  await pause()
  return who === 'host' ? core.hostAction(db.store, db.ORG, body, db.env()) : core.guestAction(db.store, body, db.env())
}
export const editions = (action, body = {}) => (PRACTICE ? practice('host', { action, ...body }) : invoke('editions', { action, ...body }))
export const mine = (token, action, body = {}) => (PRACTICE ? practice('guest', { action, token, ...body }) : invoke('me', { action, token, ...body }))
export const ask = (action, body = {}) => (PRACTICE ? practice('guest', { action, ...body }) : invoke('me', { action, ...body })) // no private link needed
