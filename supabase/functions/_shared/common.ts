import { createClient } from 'npm:@supabase/supabase-js@2'

export const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Max-Age': '86400', // so a browser asks permission once, not before every call
}

export function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...cors, 'Content-Type': 'application/json' },
  })
}

export const fail = (message: string, status = 400) => json({ error: message }, status)

// Service-role client: bypasses RLS. Never exposed to the browser.
export const db = createClient(
  Deno.env.get('SUPABASE_URL')!,
  Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
  { auth: { persistSession: false } },
)

/** Normalise Nigerian numbers to 234XXXXXXXXXX. Returns null if invalid. */
export { normPhone } from './core.ts'

export function token(len = 10) {
  const alphabet = 'abcdefghjkmnpqrstuvwxyz23456789' // no look-alikes
  const bytes = crypto.getRandomValues(new Uint8Array(len))
  return Array.from(bytes, b => alphabet[b % alphabet.length]).join('')
}

export const firstName = (n: string) => String(n || '').trim().split(/\s+/)[0]

export const validEmail = (e: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(e || '').trim())

const PAYSTACK = 'https://api.paystack.co'
export async function paystack(path: string, init: RequestInit = {}) {
  const res = await fetch(PAYSTACK + path, {
    ...init,
    headers: {
      Authorization: `Bearer ${(Deno.env.get('PAYSTACK_SECRET_KEY') || '').trim()}`,
      'Content-Type': 'application/json',
      ...(init.headers || {}),
    },
  })
  const body = await res.json().catch(() => ({}))
  if (!res.ok || body.status === false) throw new Error(body.message || `Paystack ${res.status}`)
  return body.data
}

/** Mark a registration paid if Paystack confirms the exact amount. Idempotent. */
export async function settle(reference: string) {
  const { data: reg } = await db.from('reg_registrations')
    .select('id, status, total_kobo').eq('reference', reference).maybeSingle()
  if (!reg) return { status: 'unknown' as const }
  if (reg.status === 'paid') return { status: 'paid' as const, id: reg.id }

  const tx = await paystack(`/transaction/verify/${encodeURIComponent(reference)}`)
  if (tx.status !== 'success') return { status: 'pending' as const, id: reg.id }
  if (Number(tx.amount) !== reg.total_kobo || tx.currency !== 'NGN') {
    console.error('Amount mismatch', reference, tx.amount, reg.total_kobo)
    return { status: 'mismatch' as const, id: reg.id }
  }
  const { error } = await db.from('reg_registrations')
    .update({ status: 'paid', paid_at: new Date().toISOString() })
    .eq('id', reg.id).eq('status', 'pending')
  if (error) {
    // Most likely: this phone already holds a paid seat (unique index).
    console.error('Settle failed', reference, error.message)
    return { status: 'duplicate' as const, id: reg.id }
  }
  return { status: 'paid' as const, id: reg.id }
}

// Paystack's local fee (1.5% + ₦100, ₦100 waived under ₦2,500, capped at ₦2,000), passed to the payer.
// Grossed up so that after Paystack's cut the host still receives the full price. Rounded up to the naira.
export function cardFee(kobo: number) {
  if (!kobo || kobo <= 0) return 0
  let gross = Math.ceil((kobo + 10000) / 0.985)
  if (gross < 250000) gross = Math.ceil(kobo / 0.985)
  const fee = Math.min(gross - kobo, 200000)
  return Math.ceil(fee / 100) * 100
}

// Email through Resend, from Nice2Meetya!'s own address. Replies go there, and to Sam's Gmail for now.
export async function sendEmail(to: string, subject: string, html: string, text: string, sender = '') {
  const key = Deno.env.get('RESEND_API_KEY')
  if (!key) throw new Error('Email is not set up yet')
  const name = sender.replace(/[^\p{L}\p{N} .'-]/gu, '').trim()
  const from = `${name ? `${name} at ` : ''}Nice2Meetya! <n2my@maisondeslesnobles.com>`
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from, to: [to], subject, html, text, reply_to: ['n2my@maisondeslesnobles.com', 'oluxammie@gmail.com'] }),
  })
  if (!res.ok) throw new Error(`Email failed (${res.status}): ${(await res.text()).slice(0, 200)}`)
}

// One simple, on-brand email layout: dark band, gold wordmark, plain paragraphs, one button
export function emailLayout(paragraphs: string[], button: { label: string; url: string }, signoff = 'Sam') {
  const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  const ps = paragraphs.map(p => `<p style="margin:0 0 16px;font-size:15px;line-height:1.6;color:#e8e4dc">${esc(p)}</p>`).join('')
  const html = `<div style="background:#0a0a0a;padding:32px 20px;font-family:Helvetica,Arial,sans-serif">
  <div style="max-width:480px;margin:0 auto">
    <p style="margin:0 0 28px;font-size:22px;letter-spacing:2px;font-weight:bold;color:#ffffff">NICE2<span style="color:#c9a84c">MEETYA!</span></p>
    ${ps}
    <p style="margin:26px 0 30px"><a href="${button.url}" style="background:#c9a84c;color:#0a0a0a;text-decoration:none;padding:13px 22px;font-size:12px;letter-spacing:2px;text-transform:uppercase;font-weight:bold">${esc(button.label)}</a></p>
    <p style="margin:0;font-size:15px;color:#e8e4dc">${esc(signoff)}</p>
  </div></div>`
  const text = `${paragraphs.join('\n\n')}\n\n${button.label}: ${button.url}\n\n${signoff}`
  return { html, text }
}
