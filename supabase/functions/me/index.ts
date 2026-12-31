// A guest's own page. The long private token in their link is the key; it only ever opens their own things.
import { cors, json, fail } from '../_shared/common.ts'
import { guestAction, Oops } from '../_shared/editions_core.ts'
import { store, env } from '../_shared/editions_server.ts'

Deno.serve(async req => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })
  try { return json(await guestAction(store, await req.json(), env())) }
  catch (e) {
    if (e instanceof Oops) return fail(e.message)
    console.error(e)
    return fail('Something went wrong. Try again shortly.', 500)
  }
})
