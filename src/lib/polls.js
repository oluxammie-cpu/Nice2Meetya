import { useEffect, useState } from 'react'
import { supabase } from './supabase.js'

// One id per phone, so each phone gets one vote per question (and can change it)
export function deviceId() {
  try {
    let d = localStorage.getItem('n2my_device')
    if (!d) { d = Array.from(crypto.getRandomValues(new Uint8Array(12)), b => b.toString(16).padStart(2, '0')).join(''); localStorage.setItem('n2my_device', d) }
    return d
  } catch { return 'nostorage-' + Math.random().toString(36).slice(2) }
}

export async function castVote(poll, answer) {
  const { data, error } = await supabase.rpc('cast_vote', {
    code: sessionStorage.getItem('n2my_guest_code') || '', p_poll: poll, p_device: deviceId(), p_answer: answer,
  })
  if (error || !data) throw new Error('Your vote did not go through. Try again.')
}

// The story the host is reading out right now: { text, total } or null
export function useStory(poll, index) {
  const [st, setSt] = useState(null)
  useEffect(() => {
    if (!poll) { setSt(null); return }
    let live = true
    const pull = async () => {
      const { data } = await supabase.rpc('story_at', { p_poll: poll, p_index: index || 0 })
      if (live) setSt(data && data[0] ? { text: data[0].answer, total: data[0].total } : null)
    }
    pull()
    const t = setInterval(pull, 4000)
    return () => { live = false; clearInterval(t) }
  }, [poll, index])
  return st
}

// Live counts for the screen and the console: { [poll]: { [answer]: n } }
export function usePollCounts(keys, every = 2000) {
  const [counts, setCounts] = useState({})
  const sig = keys.join('|')
  useEffect(() => {
    if (!keys.length) { setCounts({}); return }
    let live = true
    const pull = async () => {
      const { data } = await supabase.rpc('poll_counts', { p_polls: keys })
      if (!live || !data) return
      const out = {}
      data.forEach(r => { (out[r.poll] = out[r.poll] || {})[r.answer] = Number(r.n) })
      setCounts(out)
    }
    pull()
    const t = setInterval(pull, every)
    return () => { live = false; clearInterval(t) }
  }, [sig]) // eslint-disable-line
  return counts
}
