// The real database and the real Paystack, for the shared booking rules
import { db, normPhone, token, paystack } from './common.ts'
import { lagosToday } from './terms.ts'
import type { Store, Env } from './editions_core.ts'

function ok<T>(r: { data: T; error: any }) { if (r.error) throw r.error; return r.data }
const where = (q: any, w: Record<string, any>) => Object.entries(w).reduce((x, [k, v]) => x.eq(k, v), q)

export const store: Store = {
  async all(t, w) {
    // Reads in pages, because the database hands back at most 1,000 rows at a time
    const out: any[] = []
    for (let i = 0; ; i += 1000) {
      const rows = ok(await where(db.from(t).select('*'), w).order('id').range(i, i + 999)) as any[]
      out.push(...rows)
      if (rows.length < 1000) return out
    }
  },
  async add(t, row) { return ok(await db.from(t).insert(row).select().single()) as any },
  async set(t, w, patch) { return (ok(await where(db.from(t).update(patch), w).select()) as any[]) || [] },
  async drop(t, w) { ok(await where(db.from(t).delete(), w)) },
}

export const env = (): Env => ({
  today: lagosToday(), now: new Date().toISOString(), phone: v => normPhone(String(v ?? '')), code: token,
  pay: {
    async start(p) {
      const site = Deno.env.get('SITE_URL') || 'https://maisondeslesnobles.com', page = `${site}/me/${p.token}`
      const tx = await paystack('/transaction/initialize', { method: 'POST', body: JSON.stringify({ email: p.email, amount: p.amount, currency: 'NGN', reference: p.reference, callback_url: page, metadata: { cancel_action: page } }) })
      return tx.authorization_url
    },
    async check(reference) {
      const tx = await paystack(`/transaction/verify/${encodeURIComponent(reference)}`)
      return { ok: tx.status === 'success' && tx.currency === 'NGN', amount: Number(tx.amount) }
    },
  },
})
