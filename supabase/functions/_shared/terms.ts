// The payment rules, counted back from an edition's date. Used by the server and the pages alike.
const DAY = 86400000
const ms = (d: string) => Date.parse(d + 'T00:00:00Z')

export const addDays = (d: string, n: number) => new Date(ms(d) + n * DAY).toISOString().slice(0, 10)
export const daysBetween = (from: string, to: string) => Math.round((ms(to) - ms(from)) / DAY)
export const lagosToday = () => new Date(Date.now() + 3600000).toISOString().slice(0, 10)
export const longDate = (d: string) => new Date(ms(d)).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' }).replace(',', '')
export const dayMonth = (d: string) => new Date(ms(d)).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', timeZone: 'UTC' })
export const naira = (kobo: number) => '₦' + Math.round((kobo || 0) / 100).toString().replace(/\B(?=(\d{3})+$)/g, ',')

// An evening goes by its theme; until one is chosen, by its date
export const nameOf = (e: { theme?: string; date: string }) => e.theme || dayMonth(e.date)

type Rules = { half_days: number; move_days: number; full_days: number }
export const deadlines = (date: string, r: Rules) => ({
  half: addDays(date, -r.half_days), move: addDays(date, -r.move_days), full: addDays(date, -r.full_days),
})

// The first milestone: half, rounded up to the next ₦5,000 so nobody is asked for an odd amount (₦45,000 gives ₦25,000)
export const halfOf = (price: number) => Math.min(price, Math.ceil(price / 1000000) * 500000)

/** The least someone may pay now. Late bookings owe more, so nobody holds a seat on the reserve amount the day before. */
export function leastNow(b: Rules & { price_kobo: number; deposit_kobo: number }, paid: number, date: string, today: string) {
  const left = b.price_kobo - paid
  if (left <= 0) return 0
  const d = deadlines(date, b)
  let least = Math.min(b.deposit_kobo, left)
  if (today >= d.half) least = Math.max(least, halfOf(b.price_kobo) - paid)
  if (paid === 0 && today >= d.move) least = left
  if (today >= d.full) least = left
  return Math.min(least, left)
}

/** Where a booking stands today. */
export function standing(b: Rules & { price_kobo: number }, paid: number, date: string, today: string) {
  const d = deadlines(date, b), left = Math.max(0, b.price_kobo - paid)
  if (!left) return { left, late: false, due: null as string | null, owes: 0 }
  const needsHalf = paid < halfOf(b.price_kobo)
  if (needsHalf && today <= d.half) return { left, late: false, due: d.half, owes: halfOf(b.price_kobo) - paid }
  if (needsHalf) return { left, late: true, due: d.half, owes: halfOf(b.price_kobo) - paid }
  return { left, late: today > d.full, due: d.full, owes: left }
}

// Paystack's local fee (1.5% + ₦100, ₦100 waived under ₦2,500, capped at ₦2,000), paid by the guest
export function cardFee(kobo: number) {
  if (!kobo || kobo <= 0) return 0
  let gross = Math.ceil((kobo + 10000) / 0.985)
  if (gross < 250000) gross = Math.ceil(kobo / 0.985)
  return Math.ceil(Math.min(gross - kobo, 200000) / 100) * 100
}

export const AREAS = ['Mainland', 'Island', 'Outside Lagos', 'Abroad']
