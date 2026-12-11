// A person's private 2027 commitment. The words are locked in this browser (AES-GCM) before they are
// saved; the key lives only in the person's own link (#k=…) and on their phone. The server never sees it.
import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase.js'
import { MOCK, waLink } from '../reg/api.js'
import s from './Commit.module.css'

/* ── crypto ── */
const toB64 = buf => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
const fromB64 = str => Uint8Array.from(atob(str.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((str.length + 3) % 4)), c => c.charCodeAt(0))
async function newKey() {
  const k = await crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, true, ['encrypt', 'decrypt'])
  return toB64(await crypto.subtle.exportKey('raw', k))
}
const importKey = raw => crypto.subtle.importKey('raw', fromB64(raw), 'AES-GCM', false, ['encrypt', 'decrypt'])
async function lock(raw, text) {
  const iv = crypto.getRandomValues(new Uint8Array(12))
  const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await importKey(raw), new TextEncoder().encode(text))
  return { cipher: toB64(ct), iv: toB64(iv) }
}
async function unlock(raw, cipher, iv) {
  const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: fromB64(iv) }, await importKey(raw), fromB64(cipher))
  return new TextDecoder().decode(pt)
}

/* ── key storage: the link fragment first, then this phone ── */
const store = token => `n2my_commit_${token}`
function findKey(token) {
  const m = window.location.hash.match(/k=([A-Za-z0-9_-]+)/)
  if (m) { try { localStorage.setItem(store(token), m[1]) } catch {} return m[1] }
  try { return localStorage.getItem(store(token)) } catch { return null }
}
function keepKey(token, raw) {
  try { localStorage.setItem(store(token), raw) } catch {}
  window.history.replaceState(null, '', `${window.location.pathname}#k=${raw}`)
}

/* ── api ── */
// Preview only: a pretend server kept in sessionStorage so a reload behaves like the real thing
const loadMem = () => { try { return JSON.parse(sessionStorage.getItem('n2my_commit_mock')) } catch { return null } }
const memory = loadMem() || { written: false, ciphertext: null, iv: null, checkins: [], round: { id: 'r1', label: 'Edition X' } }
const saveMem = () => { try { sessionStorage.setItem('n2my_commit_mock', JSON.stringify(memory)) } catch {} }
async function api(action, body) {
  if (MOCK) {
    setTimeout(saveMem, 0)
    if (action === 'get') return { firstName: 'Tolu', written: memory.written, ciphertext: memory.ciphertext, iv: memory.iv,
      round: memory.written && !memory.checkins.length ? memory.round : null, checkins: memory.checkins }
    if (action === 'write') { Object.assign(memory, { written: true, ciphertext: body.ciphertext, iv: body.iv }); return { ok: true } }
    if (action === 'checkin') { memory.checkins.push({ label: memory.round.label, score: body.score, note_cipher: body.note_cipher, note_iv: body.note_iv }); return { ok: true } }
  }
  const { data, error } = await supabase.functions.invoke('commitment', { body: { action, ...body } })
  if (error) {
    let message = 'Connection problem. Try again.'
    try { message = (await error.context.json()).error || message } catch {}
    throw new Error(message)
  }
  return data
}

const SCORES = [
  [1, 'Not started'], [2, 'Slow going'], [3, 'Moving'], [4, 'On track'], [5, 'Nearly there'],
]

function Shell({ children }) {
  return (
    <div className={s.page}>
      <div className={s.col}>
        <p className={s.house}>Maison des Nobles</p>
        <p className={s.brand}>NICE2<span>MEETYA!</span></p>
        <p className={s.edition}>Your 2027 commitment</p>
        {children}
      </div>
    </div>
  )
}

export default function CommitApp() {
  const token = window.location.pathname.split('/')[2] || ''
  const [data, setData] = useState(null)
  const [err, setErr] = useState('')
  const [key, setKey] = useState(() => findKey(token))
  const [words, setWords] = useState('')        // what they are typing, or what we unlocked
  const [notes, setNotes] = useState({})        // unlocked check-in notes by index
  const [fresh, setFresh] = useState(false)     // just locked it in: show the "send yourself the key" step
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState('')
  const [score, setScore] = useState(0)
  const [note, setNote] = useState('')
  const [copied, setCopied] = useState(false)

  async function load() {
    try {
      const d = await api('get', { token })
      setData(d)
      if (d.written && key) {
        try {
          setWords(await unlock(key, d.ciphertext, d.iv))
          const out = {}
          for (const [i, c] of (d.checkins || []).entries())
            if (c.note_cipher) { try { out[i] = await unlock(key, c.note_cipher, c.note_iv) } catch {} }
          setNotes(out)
        } catch { setKey(null) }
      }
    } catch (e) { setErr(e.message) }
  }
  useEffect(() => { load() }, [])

  const privateLink = key ? `${window.location.origin}/c/${token}#k=${key}` : ''

  async function write() {
    const text = words.trim()
    if (text.length < 3) return
    setBusy(true); setMsg('')
    try {
      const raw = await newKey()
      const { cipher, iv } = await lock(raw, text)
      await api('write', { token, ciphertext: cipher, iv })
      keepKey(token, raw); setKey(raw); setFresh(true)
      await load()
    } catch (e) { setMsg(e.message) }
    setBusy(false)
  }

  async function checkin() {
    if (!score) return
    setBusy(true); setMsg('')
    try {
      let locked = {}
      if (note.trim() && key) { const l = await lock(key, note.trim()); locked = { note_cipher: l.cipher, note_iv: l.iv } }
      await api('checkin', { token, round_id: data.round.id, score, ...locked })
      setScore(0); setNote('')
      await load()
    } catch (e) { setMsg(e.message) }
    setBusy(false)
  }

  async function copy() {
    try { await navigator.clipboard.writeText(privateLink); setCopied(true); setTimeout(() => setCopied(false), 1800) } catch {}
  }

  if (err) return <Shell><p className={s.muted}>{err}</p></Shell>
  if (!data) return <Shell><p className={s.muted}>One moment</p></Shell>

  /* Not written yet */
  if (!data.written) return (
    <Shell>
      <h1 className={s.title}>Hi {data.firstName}.</h1>
      <p className={s.body}>What did you commit to last night? Write it the way you'd want to read it next December.</p>
      <label className={s.label}>By next December, I will have…</label>
      <textarea className={s.area} rows={6} maxLength={2000} value={words} onChange={e => setWords(e.target.value)} autoFocus />
      <p className={s.privacy}>Only you can read this. It's locked on this phone before it's saved, so not Sam, not anyone else, can open it.</p>
      {msg && <p className={s.err}>{msg}</p>}
      <button className="btn btn-gold" style={{ width: '100%' }} disabled={busy || words.trim().length < 3} onClick={write}>
        {busy ? 'Locking…' : 'Lock it in'}
      </button>
    </Shell>
  )

  const keyStep = (
    <section className={s.key}>
      <p className={s.keyTitle}>Send yourself the key</p>
      <p className={s.body}>This link is the only way to open your commitment on another phone, and next December. Nobody else has it, so we can't send it again. Send it to yourself now.</p>
      <div className={s.actions}>
        <a className="btn btn-gold" target="_blank" rel="noreferrer"
           href={waLink(`My N2MY commitment. Private link, keep it: ${privateLink}`)}>Send to myself on WhatsApp</a>
        <button className="btn btn-ghost" onClick={copy}>{copied ? 'Copied' : 'Copy link'}</button>
      </div>
    </section>
  )

  const checkinBox = data.round && (
    <section className={s.check}>
      <p className={s.keyTitle}>{data.round.label}: how's it going?</p>
      <div className={s.scores}>
        {SCORES.map(([n, label]) => (
          <button key={n} className={`${s.score} ${score === n ? s.scoreOn : ''}`} onClick={() => setScore(n)}>
            <b>{n}</b><span>{label}</span>
          </button>
        ))}
      </div>
      {key && <textarea className={s.area} rows={3} maxLength={1000} placeholder="A line on where things stand (optional, locked like the rest)"
                value={note} onChange={e => setNote(e.target.value)} />}
      {msg && <p className={s.err}>{msg}</p>}
      <button className="btn btn-gold" style={{ width: '100%' }} disabled={busy || !score} onClick={checkin}>
        {busy ? 'Saving…' : 'Check in'}
      </button>
    </section>
  )

  const history = (data.checkins || []).length > 0 && (
    <ul className={s.history}>
      {data.checkins.map((c, i) => (
        <li key={i}>
          <span className={s.histLabel}>{c.label}</span>
          <span className={s.histScore}>{c.score} · {SCORES[c.score - 1][1]}</span>
          {notes[i] && <span className={s.histNote}>{notes[i]}</span>}
        </li>
      ))}
    </ul>
  )

  /* Written, but this phone doesn't have the key */
  if (!key) return (
    <Shell>
      <h1 className={s.title}>Your commitment is locked.</h1>
      <p className={s.body}>Open it with the private link you sent yourself on WhatsApp. Search your chats for "My N2MY commitment".</p>
      {data.round && <p className={s.body}>You can still check in from here without opening it.</p>}
      {checkinBox}
      {history}
    </Shell>
  )

  /* Written and unlocked */
  return (
    <Shell>
      {fresh && <h1 className={s.title}>Locked in.</h1>}
      <blockquote className={s.words}><span className={s.label}>By next December, I will have…</span>{words}</blockquote>
      {fresh ? keyStep : checkinBox}
      {history}
      {!fresh && <p className={s.privacy}>Only you can read this. Keep your private link safe; it's the only key.</p>}
    </Shell>
  )
}
