import { supabase } from '../lib/supabase.js'
import * as mock from './mock.js'

// Preview mode: no backend configured, or forced with VITE_REG_MOCK=1
export const MOCK = import.meta.env.VITE_REG_MOCK === '1' || !import.meta.env.VITE_SUPABASE_URL

async function invoke(fn, body) {
  const { data, error } = await supabase.functions.invoke(fn, { body })
  if (error) {
    let message = 'Connection problem. Try again.'
    try { message = (await error.context.json()).error || message } catch {}
    throw new Error(message)
  }
  return data
}

export const reg = (action, body = {}) =>
  MOCK ? mock.reg(action, body) : invoke('registration', { action, ...body })

export const host = (action, body = {}) =>
  MOCK ? mock.host(action, body) : invoke('registration-host', { action, slug: 'ix', ...body })

export const naira = kobo =>
  '₦' + Math.round((kobo || 0) / 100).toLocaleString('en-NG')

export const siteUrl = () => window.location.origin
export const alumniLink = t => `${siteUrl()}/ix/${t}`
export const guestLink  = t => `${siteUrl()}/ix/g/${t}`

export function waLink(text, phone) {
  let d = String(phone || '').replace(/\D/g, '')
  if (d.startsWith('0') && d.length === 11) d = '234' + d.slice(1)
  return `https://wa.me/${d}?text=${encodeURIComponent(text)}`
}

// Paystack's local fee (1.5% + ₦100, ₦100 waived under ₦2,500, capped at ₦2,000), passed to the payer.
// Grossed up so that after Paystack's cut the host still receives the full price. Rounded up to the naira.
export function cardFee(kobo) {
  if (!kobo || kobo <= 0) return 0
  let gross = Math.ceil((kobo + 10000) / 0.985)
  if (gross < 250000) gross = Math.ceil(kobo / 0.985)
  const fee = Math.min(gross - kobo, 200000)
  return Math.ceil(fee / 100) * 100
}
