// Host-only: editions, invitations and bookings
import { cors, json, fail } from '../_shared/common.ts'
import { hostFrom } from '../_shared/host.ts'
import { hostAction, Oops } from '../_shared/editions_core.ts'
import { store, env } from '../_shared/editions_server.ts'
import { stir } from '../_shared/practice.ts'

Deno.serve(async req => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })
  try {
    const me = await hostFrom(req)
    if (!me) return fail('Not authorised.', 401)
    const b = await req.json()
    if (me.practice && b.action === 'overview') await stir(store, me.org, env()).catch(e => console.error('practice', e))
    return json(await hostAction(store, me.org, b, env()))
  } catch (e) {
    if (e instanceof Oops) return fail(e.message)
    console.error(e)
    return fail('Something went wrong. Try again.', 500)
  }
})
