// Host-only: editions, invitations and bookings
import { cors, json, fail } from '../_shared/common.ts'
import { hostFrom } from '../_shared/host.ts'
import { hostAction, Oops } from '../_shared/editions_core.ts'
import { store, env } from '../_shared/editions_server.ts'

Deno.serve(async req => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })
  try {
    const me = await hostFrom(req)
    if (!me) return fail('Not authorised.', 401)
    return json(await hostAction(store, me.org, await req.json(), env()))
  } catch (e) {
    if (e instanceof Oops) return fail(e.message)
    console.error(e)
    return fail('Something went wrong. Try again.', 500)
  }
})
