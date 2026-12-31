// Who is signed in, and what we already fetched, so moving between the host pages is instant.
// Kept in memory only: closing the tab or signing out forgets it.
import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase.js'
import { PRACTICE, invoke } from '../lib/backend.js'

let known = PRACTICE
const kept = {}
export const recall = k => (PRACTICE ? null : kept[k] || null)
export const keep = (k, v) => { if (!PRACTICE) kept[k] = v; return v }

// Whoever is signed in signs their own messages
export const myName = () => (PRACTICE ? 'Sam' : kept.people?.me?.name || 'Nice2Meetya!')

export function useSignedIn() {
  const [authed, setAuthed] = useState(known), [checking, setChecking] = useState(!known)
  useEffect(() => {
    if (PRACTICE) return
    const set = session => { known = !!session; if (!known) for (const k in kept) delete kept[k]; setAuthed(known); setChecking(false) }
    supabase.auth.getSession().then(({ data }) => set(data.session))
    const { data: sub } = supabase.auth.onAuthStateChange((_e, session) => set(session))
    return () => sub.subscription.unsubscribe()
  }, [])
  return { authed, checking }
}

export async function hostInvoke(fn, body) {
  const { data } = await supabase.auth.getSession()
  return invoke(fn, body, data.session?.access_token || '')
}
