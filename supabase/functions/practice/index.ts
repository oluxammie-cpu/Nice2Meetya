// A host's practice space: opening it, starting again, and guests' pretend payments
import { cors, json, fail, db } from '../_shared/common.ts'
import { hostFrom } from '../_shared/host.ts'
import { Oops } from '../_shared/core.ts'
import { store, env } from '../_shared/editions_server.ts'
import { fillPractice, practiceView, pretendPay } from '../_shared/practice.ts'

function ok<T>(r: { data: T; error: any }) { if (r.error) throw r.error; return r.data }
const spaceOf = async (email: string) => ok(await db.from('organisers').select('id, created_at').eq('practice_for', email).maybeSingle()) as { id: string; created_at: string } | null

async function clear(email: string) {
  const space = await spaceOf(email)
  if (!space) return
  ok(await db.from('payments').delete().eq('organiser_id', space.id))
  ok(await db.from('bookings').delete().eq('organiser_id', space.id))
  ok(await db.from('organisers').delete().eq('id', space.id).eq('practice_for', email)) // everything else goes with it
}
async function fresh(email: string) {
  const r = await db.from('organisers').insert({ name: `Practice: ${email}`, practice_for: email }).select('id').single()
  if (r.error?.code === '23505') return (await spaceOf(email))!.id // opened twice at once; the other one is filling it
  const { id } = ok(r) as { id: string }
  try { await fillPractice(async (t, rows) => ok(await db.from(t).insert(rows)), id, env()) }
  catch (e) { await clear(email); throw e }
  return id
}

Deno.serve(async req => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })
  try {
    const b = await req.json()
    if (b.action === 'pay') return json(await pretendPay(store, b, env()))
    const me = await hostFrom(req, false)
    if (!me) return fail('Not authorised.', 401)
    if (b.action === 'restart') await clear(me.email)
    else if (b.action !== 'open') return fail('Unknown action')
    let space = await spaceOf(me.email)
    if (space && Date.now() - Date.parse(space.created_at) > 21 * 86400000) { await clear(me.email); space = null } // dates in an old one no longer make sense
    return json(await practiceView(store, space?.id || await fresh(me.email), env()))
  } catch (e) {
    if (e instanceof Oops) return fail(e.message)
    console.error(e)
    return fail('Something went wrong. Try again.', 500)
  }
})
