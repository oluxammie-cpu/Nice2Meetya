// Who is signed in, and whose list they may see
import { createClient } from 'npm:@supabase/supabase-js@2'
import { db } from './common.ts'

export async function hostFrom(req: Request) {
  const jwt = (req.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '')
  if (!jwt) return null
  const client = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_ANON_KEY')!)
  const { data } = await client.auth.getUser(jwt)
  const email = data.user?.email?.toLowerCase()
  if (!email) return null
  const { data: row } = await db.from('hosts').select('name, organiser_id').eq('email', email).maybeSingle()
  return row?.organiser_id ? { email, name: row.name, org: row.organiser_id as string } : null
}
