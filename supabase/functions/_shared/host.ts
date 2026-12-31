// Who is signed in, and whose list they may see
import { createClient } from 'npm:@supabase/supabase-js@2'
import { db } from './common.ts'

/** With ?practice=1 the host works on their own practice space, never the real list. */
export async function hostFrom(req: Request, mayPractise = true) {
  const jwt = (req.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '')
  if (!jwt) return null
  const client = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_ANON_KEY')!)
  const { data } = await client.auth.getUser(jwt)
  const email = data.user?.email?.toLowerCase()
  if (!email) return null
  const { data: row } = await db.from('hosts').select('name, organiser_id').eq('email', email).maybeSingle()
  if (row?.organiser_id && mayPractise && new URL(req.url).searchParams.get('practice')) {
    const { data: space } = await db.from('organisers').select('id').eq('practice_for', email).maybeSingle()
    return space ? { email, name: row.name, org: space.id as string, practice: true } : null
  }
  return row?.organiser_id ? { email, name: row.name, org: row.organiser_id as string, practice: false } : null
}
