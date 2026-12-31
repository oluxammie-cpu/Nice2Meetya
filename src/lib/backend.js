import { supabase } from './supabase.js'
// Practice mode: on when no backend is configured, or forced with VITE_REG_MOCK=1
export const PRACTICE = import.meta.env.VITE_REG_MOCK === '1' || !import.meta.env.VITE_SUPABASE_URL

export async function invoke(fn, body) {
  const { data, error } = await supabase.functions.invoke(fn, { body })
  if (!error) return data
  let message = 'Connection problem. Try again.'
  try { message = (await error.context.json()).error || message } catch { /* keep the plain message */ }
  throw new Error(message)
}
