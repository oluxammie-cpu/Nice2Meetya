// One of the crew's own page. The private token in their link is the key; it shows their jobs for the evening and nothing about guests.
import { cors, json, fail } from '../_shared/common.ts'
import { Oops } from '../_shared/core.ts'
import { crewAction } from '../_shared/crew_core.ts'
import { store, env } from '../_shared/editions_server.ts'

Deno.serve(async req => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })
  try { return json(await crewAction(store, await req.json(), env())) }
  catch (e) {
    if (e instanceof Oops) return fail(e.message)
    console.error(e)
    return fail('Something went wrong. Try again.', 500)
  }
})
