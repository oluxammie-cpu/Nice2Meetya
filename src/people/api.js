import { supabase } from '../lib/supabase.js'
import * as mock from './mock.js'

// Practice mode: made-up people, nothing saved. On when no backend is configured, or forced with VITE_REG_MOCK=1
export const MOCK = import.meta.env.VITE_REG_MOCK === '1' || !import.meta.env.VITE_SUPABASE_URL

export async function people(action, body = {}) {
  if (MOCK) return mock.people(action, body)
  const { data, error } = await supabase.functions.invoke('people', { body: { action, ...body } })
  if (error) {
    let message = 'Connection problem. Try again.'
    try { message = (await error.context.json()).error || message } catch { /* keep the plain message */ }
    throw new Error(message)
  }
  return data
}
