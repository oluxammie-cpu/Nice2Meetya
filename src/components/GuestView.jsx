import { useState, useEffect, useCallback, useRef } from 'react'
import { supabase } from '../lib/supabase.js'
import { formatOf, pollKey, momentKey } from '../lib/formats.js'
import { castVote, useStory } from '../lib/polls.js'
import styles from './GuestView.module.css'

const DEFAULT_GROUPS = ['Onyx', 'Amber', 'Ivory', 'Pearl', 'Sage', 'Ruby']

const GROUP_STYLE = {
  'Onyx':  { bg: 'rgba(255,255,255,0.05)', border: 'rgba(255,255,255,0.2)',  color: '#FFFFFF' },
  'Amber': { bg: 'rgba(201,168,76,0.1)',   border: 'rgba(201,168,76,0.5)',   color: '#C9A84C' },
  'Ivory': { bg: 'rgba(240,235,215,0.07)', border: 'rgba(240,235,215,0.3)',  color: '#F0EBDC' },
  'Pearl': { bg: 'rgba(180,200,220,0.08)', border: 'rgba(180,200,220,0.35)', color: '#B4C8DC' },
  'Sage':  { bg: 'rgba(140,180,140,0.08)', border: 'rgba(140,180,140,0.35)', color: '#8CB48C' },
  'Ruby':  { bg: 'rgba(232,41,26,0.08)',   border: 'rgba(232,41,26,0.35)',   color: '#E8291A' },
  'Exhale':   { bg: 'rgba(180,200,220,0.08)', border: 'rgba(180,200,220,0.35)', color: '#B4C8DC' },
  'Recharge': { bg: 'rgba(201,168,76,0.1)',   border: 'rgba(201,168,76,0.5)',   color: '#C9A84C' },
  'Thrive':   { bg: 'rgba(140,180,140,0.08)', border: 'rgba(140,180,140,0.35)', color: '#8CB48C' },
}

const SPY_MISSIONS = [
  "Discover something about one person tonight that they have never posted on social media and probably never will. Don't ask directly — let it come up naturally.",
  "Find one person whose current life looks nothing like what they planned 10 years ago. Find out what changed. The best discoveries come through listening, not asking.",
  "Discover one person's best mistake — the thing that went wrong and turned out to be exactly right. People love talking about this. Give them the space.",
]

// The host's own missions (Settings) win over the built-in three
function missionText(event, i) {
  try {
    const list = JSON.parse(event?.spy_missions || '[]')
    const m = list[i]
    if (m) return typeof m === 'string' ? m : m.brief || m.title
  } catch {}
  return SPY_MISSIONS[i] || ''
}

// Tonight's vote, driven by the host's console
function PollCard({ cue, event }) {
  const p = cue.poll
  const key = pollKey(cue, event)
  const mineKey = 'n2my_vote_' + event.id + '_' + key
  const [mine, setMine] = useState(() => { try { return localStorage.getItem(mineKey) || '' } catch { return '' } })
  const [word, setWord] = useState('')
  const [err, setErr] = useState('')
  const [editing, setEditing] = useState(false)
  useEffect(() => { try { setMine(localStorage.getItem(mineKey) || '') } catch { setMine('') } setEditing(false); setErr('') }, [mineKey])
  async function vote(a) {
    setErr('')
    try { await castVote(key, a); setMine(a); setEditing(false); try { localStorage.setItem(mineKey, a) } catch {} }
    catch (e) { setErr(e.message) }
  }
  const pair = p.kind === 'pairs' ? p.items[Math.min(event.poll_index || 0, p.items.length - 1)] : null
  return (
    <div className={styles.pollCard}>
      <p className={styles.mentiLabel}>{p.kind === 'pairs' ? `This or That · ${(event.poll_index || 0) + 1} of ${p.items.length}` : p.kind === 'story' ? 'Your 2026' : 'Your vote'}</p>
      {p.kind === 'story' && (mine && !editing ? <>
        <p className={styles.pollQ}>Your story is in.</p>
        <p className={styles.pollNote}>Sam reads them out after dinner, without names. <button className={styles.pollLink} onClick={() => { setWord(mine); setEditing(true) }}>Change it</button></p>
      </> : <>
        <p className={styles.pollNote} style={{ marginBottom: 10 }}>{p.q}</p>
        <textarea className={styles.pollText} rows={4} maxLength={240} value={word} placeholder="This year I…" onChange={e => setWord(e.target.value)} />
        <button className={styles.btnGold} disabled={!word.trim()} onClick={() => vote(word.trim())}>Send to Sam</button>
      </>)}
      {p.kind === 'word' && (mine && !editing ? <>
        <p className={styles.pollQ}>{p.q}</p>
        <p className={styles.pollMine}>“{mine}”</p>
        <p className={styles.pollNote}>Look up at the screen. <button className={styles.pollLink} onClick={() => setEditing(true)}>Change</button></p>
      </> : <>
        <p className={styles.pollQ}>{p.q}</p>
        <div className={styles.lookupRow}>
          <input className={styles.input} value={word} maxLength={24} placeholder="One word" onChange={e => setWord(e.target.value.replace(/\s+/g, ' '))} onKeyDown={e => e.key === 'Enter' && word.trim() && vote(word.trim().split(' ')[0])} />
          <button className={styles.btnGold} disabled={!word.trim()} onClick={() => vote(word.trim().split(' ')[0])}>Send</button>
        </div>
      </>)}
      {pair && <>
        <p className={styles.pollQ}>{pair[0]} or {pair[1]}?</p>
        <div className={styles.pollPair}>
          {['a', 'b'].map((k, j) => <button key={k} className={`${styles.pollBtn} ${mine === k ? styles.pollOn : ''}`} onClick={() => vote(k)}>{pair[j]}</button>)}
        </div>
      </>}
      {p.kind === 'choice' && <>
        <p className={styles.pollQ}>{p.q}</p>
        <div className={styles.pollList}>
          {p.items.map((t, j) => <button key={j} className={`${styles.pollBtn} ${mine === String(j) ? styles.pollOn : ''}`} onClick={() => vote(String(j))}>{t}</button>)}
        </div>
      </>}
      {err && <p className={styles.lookupErr}>{err}</p>}
    </div>
  )
}

// The story Sam is reading out; no names
function StoryCard({ cue, event }) {
  const st = useStory(cue.read, event.poll_index || 0)
  if (!st) return null
  return (
    <div className={styles.pollCard}>
      <p className={styles.mentiLabel}>Whose 2026 was this? · {Math.min((event.poll_index || 0) + 1, st.total)} of {st.total}</p>
      <p className={styles.pollQ}>“{st.text}”</p>
      <p className={styles.pollNote}>Guess first. The owner owns up after.</p>
    </div>
  )
}

// The year in moments: pick a side, guess the number, or just talk
function MomentCard({ cue, event, name }) {
  const k = Math.min(event.poll_index || 0, cue.moments.length - 1), mo = cue.moments[k], key = momentKey(k)
  const mineKey = 'n2my_vote_' + event.id + '_' + key
  const [mine, setMine] = useState('')
  const [val, setVal] = useState('')
  const [err, setErr] = useState('')
  useEffect(() => { try { setMine(localStorage.getItem(mineKey) || '') } catch { setMine('') } setVal(''); setErr('') }, [mineKey])
  async function vote(a, show = a) {
    setErr('')
    try { await castVote(key, a); setMine(show); try { localStorage.setItem(mineKey, show) } catch {} }
    catch (e) { setErr(e.message) }
  }
  const num = Number(String(val).replace(/[^0-9.]/g, ''))
  return (
    <div className={styles.pollCard}>
      <p className={styles.mentiLabel}>2026 · {mo.m}</p>
      <p className={styles.pollQ}>{mo.h}</p>
      {mo.side ? <>
        <p className={styles.pollNote} style={{ marginBottom: 12 }}>{mo.q}</p>
        <div className={styles.pollPair}>
          {['a', 'b'].map((x, j) => <button key={x} className={`${styles.pollBtn} ${mine === x ? styles.pollOn : ''}`} onClick={() => vote(x)}>{mo.side[j]}</button>)}
        </div>
      </> : mo.guess ? (event.reveal ? <>
        <p className={styles.pollMine}>{mo.guess.show}</p>
        <p className={styles.pollNote}>{mine ? `You guessed ${mine}. ` : ''}{mo.q}</p>
      </> : <>
        <p className={styles.pollNote} style={{ marginBottom: 10 }}>{mo.guess.ask}</p>
        {mine ? <p className={styles.pollNote}>Your guess: <b style={{ color: 'var(--gold-light)' }}>{mine}</b>. <button className={styles.pollLink} onClick={() => setMine('')}>Change</button></p> : (
          <div className={styles.lookupRow}>
            <input className={styles.input} inputMode="decimal" value={val} placeholder={mo.guess.unit} onChange={e => setVal(e.target.value)} />
            <button className={styles.btnGold} disabled={!num} onClick={() => vote(`${num}|${name || 'Someone'}`, String(num))}>Guess</button>
          </div>)}
      </>) : <p className={styles.pollMine} style={{ fontSize: 22 }}>{mo.q}</p>}
      {err && <p className={styles.lookupErr}>{err}</p>}
    </div>
  )
}

function CommitCard({ guestId, firstName }) {
  const [open, setOpen] = useState(false)
  const [phone, setPhone] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  async function go() {
    setBusy(true); setErr('')
    try {
      const res = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/commitment`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', apikey: import.meta.env.VITE_SUPABASE_ANON_KEY },
        body: JSON.stringify({ action: 'claim', guest_id: guestId, code: sessionStorage.getItem('n2my_guest_code') || '', phone }),
      })
      const out = await res.json()
      if (!res.ok) throw new Error(out.error || 'Something went wrong.')
      window.location.href = `/c/${out.token}`
    } catch (e) { setErr(e.message); setBusy(false) }
  }
  return (
    <div className={styles.spyCard}>
      <div className={styles.spyTop}><span className={styles.spyTitle}>Your 2027 commitment</span></div>
      <p className={styles.spyText}>By next December, I will have… Write it here, {firstName}; it's locked on your phone, so only you can read it.</p>
      {!open
        ? <button className={styles.btnGhost} onClick={() => setOpen(true)}>Write my 2027 commitment</button>
        : <>
          <input className={styles.input} type="tel" inputMode="tel" placeholder="Your phone number" value={phone} onChange={e => setPhone(e.target.value)} />
          <button className={styles.btnGhost} disabled={busy || phone.trim().length < 7} onClick={go}>{busy ? 'Opening…' : 'Continue'}</button>
          {err && <p className={styles.spyNote}>{err}</p>}
        </>}
    </div>
  )
}

function CountdownTimer({ endsAt }) {
  const [remaining, setRemaining] = useState(null)

  useEffect(() => {
    if (!endsAt) { setRemaining(null); return }
    const tick = () => {
      const diff = Math.max(0, Math.round((new Date(endsAt) - Date.now()) / 1000))
      setRemaining(diff)
    }
    tick()
    const id = setInterval(tick, 1000)
    return () => clearInterval(id)
  }, [endsAt])

  if (remaining === null) return null
  const mins = Math.floor(remaining / 60)
  const secs = remaining % 60
  const urgent = remaining <= 30 && remaining > 0
  const done = remaining === 0

  return (
    <div className={`${styles.timerBar} ${urgent ? styles.timerUrgent : ''} ${done ? styles.timerDone : ''}`}>
      {done
        ? 'Time is up — moving on!'
        : `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')} remaining`}
    </div>
  )
}

export default function GuestView() {
  const [event, setEvent]         = useState(null)
  const [guestName, setGuestName] = useState('')
  const [searched, setSearched]   = useState(false)
  const [myData, setMyData]       = useState(null)
  const [lookupErr, setLookupErr] = useState('')

  // Persist guest data across refresh
  useEffect(() => {
    const saved = sessionStorage.getItem('n2my_guest_data')
    if (saved) {
      try {
        const parsed = JSON.parse(saved)
        setMyData(parsed)
        setSearched(true)
      } catch {}
    }
  }, [])

  const loadEvent = useCallback(async () => {
    const { data } = await supabase
      .from('events')
      .select('id, edition, active, current_phase, current_round, current_prompt, table_count, created_at, timer_end, group_names, timer_ends_at, menti_active, menti_link, whatsapp_link, menti_presenter_link, spy_missions, format, poll_index, reveal')
      .eq('active', true)
      .single()
    if (data) setEvent(data)
  }, [])

  useEffect(() => {
    loadEvent()
    const ch = supabase
      .channel('guest-realtime')
      .on('postgres_changes', {
        event: 'UPDATE', schema: 'public', table: 'events'
      }, loadEvent)
      .subscribe()
    return () => supabase.removeChannel(ch)
  }, [loadEvent])

  async function lookupGuest() {
    const name = guestName.trim()
    if (!name || !event) return
    setLookupErr('')

    // Only a guest who entered tonight's code can look up a name, and only their own row comes back
    const { data: rows, error } = await supabase.rpc('find_guest', {
      code: sessionStorage.getItem('n2my_guest_code') || '',
      q: name,
    })
    const data = rows && rows[0]

    if (error || !data) {
      setLookupErr("We don't have that name on the list. Try a shorter version, or ask your host.")
      return
    }

    setMyData(data)
    setSearched(true)
    sessionStorage.setItem('n2my_guest_data', JSON.stringify(data))
  }

  function clearGuest() {
    setSearched(false)
    setMyData(null)
    setGuestName('')
    sessionStorage.removeItem('n2my_guest_data')
  }

  if (!event) return (
    <div className={styles.loading}>Connecting to tonight's event…</div>
  )

  // The host's console decides the step; phones read it from tonight's run sheet
  const format     = formatOf(event)
  const step       = Math.min(event.current_phase || 0, format.cues.length - 1)
  const phase      = { name: format.cues[step].title, desc: format.cues[step].phone }
  const commitFrom = format.cues.findIndex(q => q.commit)
  const canWrite   = commitFrom < 0 || step >= commitFrom
  const round      = event.current_round || 1
  const groupNames = event.group_names
    ? event.group_names.split(',').map(g => g.trim())
    : DEFAULT_GROUPS
  const myGroupIndex = myData ? myData[`round${round}_table`] : null
  const myGroup      = myGroupIndex ? (groupNames[myGroupIndex - 1] || `Group ${myGroupIndex}`) : null
  const myFirstName  = myData ? myData.name.split(' ')[0] : ''
  const gs           = myGroup && groupNames.length > 1 ? (GROUP_STYLE[myGroup] || { bg: 'rgba(201,168,76,0.1)', border: 'rgba(201,168,76,0.5)', color: '#C9A84C' }) : null

  return (
    <div className={styles.page}>

      {/* PHASE BANNER — always visible */}
      <div className={styles.phaseBanner}>{phase.name}</div>

      {/* PERSISTENT GROUP BADGE — shows once searched, stays visible always */}
      {searched && myData && myGroup && groupNames.length > 1 && (
        <div className={styles.groupBadgeBar} style={{ borderBottomColor: gs?.color || '#C9A84C' }}>
          <span className={styles.groupBadgeLabel}>Round {round}</span>
          <span className={styles.groupBadgeName} style={{ color: gs?.color || '#C9A84C' }}>
            {myGroup}
          </span>
          <span className={styles.groupBadgeHello}>· {myFirstName}</span>
        </div>
      )}

      {/* TIMER */}
      <CountdownTimer endsAt={event.timer_ends_at} />

      <div className={styles.main}>

        {/* NAME LOOKUP — shown if not yet searched */}
        {!searched && (
          <div className={styles.card}>
            <p className={styles.eyebrow}>Find your spot</p>
            <h2 className={styles.lookupTitle}>What's your name?</h2>
            <div className={styles.lookupRow}>
              <input
                className={styles.input}
                value={guestName}
                placeholder="Your name…"
                autoFocus
                onChange={e => setGuestName(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && lookupGuest()}
              />
              <button className={styles.btnGold} onClick={lookupGuest}>Find me</button>
            </div>
            {lookupErr && <p className={styles.lookupErr}>{lookupErr}</p>}
          </div>
        )}

        {/* TONIGHT'S VOTE */}
        {format.cues[step].poll && <PollCard cue={format.cues[step]} event={event} />}
        {format.cues[step].read && <StoryCard cue={format.cues[step]} event={event} />}
        {format.cues[step].moments && <MomentCard cue={format.cues[step]} event={event} name={myFirstName} />}

        {/* GROUP CARD — shown after lookup */}
        {searched && myData && (
          <>
            <div
              className={styles.groupCard}
              style={gs ? { background: gs.bg, borderColor: gs.border } : {}}
            >
              <div className={styles.groupCardBar} style={gs ? { background: gs.color } : {}} />
              {groupNames.length > 1 ? <>
                <p className={styles.groupEyebrow}>Round {round} — Your Group</p>
                <div className={styles.groupName} style={gs ? { color: gs.color } : {}}>
                  {myGroup || '—'}
                </div>
                <p className={styles.groupNote}>
                  Welcome, {myFirstName}. Find your group and settle in.
                </p>
              </> : <>
                <p className={styles.groupEyebrow}>Welcome</p>
                <div className={styles.groupName} style={{ color: '#C9A84C' }}>{myFirstName}</div>
                <p className={styles.groupNote}>One table tonight. Sit across from whoever brought you, with someone new beside you.</p>
              </>}
              <button className={styles.btnGhost} onClick={clearGuest}>
                Not you?
              </button>
            </div>

            {/* SPY MISSION */}
            {myData.is_spy && myData.spy_mission_index !== null && (
              <div className={styles.spyCard}>
                <div className={styles.spyTop}>
                  <span className={styles.spyBadge}>Agent</span>
                  <span className={styles.spyTitle}>Your Secret Mission</span>
                </div>
                <p className={styles.spyText}>{missionText(event, myData.spy_mission_index)}</p>
                <p className={styles.spyNote}>Keep this between us. Report back to nobody.</p>
              </div>
            )}

            {/* 2027 COMMITMENT — Reunion attendees write theirs here, locked on their phone */}
            {myData.can_commit && canWrite && <CommitCard guestId={myData.id} firstName={myFirstName} />}
          </>
        )}

        {/* MENTIMETER — host toggles on/off */}
        {event.menti_active && (
          <div className={styles.mentiCard}>
            <p className={styles.mentiLabel}>Vote on Mentimeter</p>
            <p className={styles.mentiDesc}>
              Cast your vote, then look up at the screen to see the room's answers live.
            </p>
            <a
              href={event.menti_link || 'https://www.menti.com/ali66d4zwhf3'}
              target="_blank"
              rel="noreferrer"
              className={styles.mentiBtn}
            >
              Open Mentimeter ↗
            </a>
          </div>
        )}

        {/* LIVE PROMPT */}
        {event.current_prompt ? (
          <div className={styles.promptCard}>
            <p className={styles.promptLabel}>Tonight's Prompt</p>
            <p className={styles.promptText}>{event.current_prompt}</p>
          </div>
        ) : null}

        {/* PHASE INFO */}
        <div className={styles.card}>
          <p className={styles.eyebrow}>What's happening now</p>
          <h3 className={styles.phaseTitle}>{phase.name}</h3>
          <p className={styles.phaseDesc}>{phase.desc}</p>
        </div>

        {/* SCHEDULE */}
        <div className={styles.scheduleCard}>
          <div className={styles.scheduleHeader}>Tonight's flow</div>
          {format.cues.map((p, i) => (
            <div
              key={i}
              className={`${styles.scheduleItem}
                ${i === step ? styles.scheduleActive : ''}
                ${i < step ? styles.scheduleDone : ''}`}
            >
              <div className={styles.scheduleDot} />
              <span className={styles.scheduleText}>{p.title}</span>
            </div>
          ))}
        </div>

        {/* WHATSAPP */}
        <div className={styles.waCard}>
          <p className={styles.waText}>Stay in the loop between editions</p>
          <a
            href={event.whatsapp_link || 'https://chat.whatsapp.com/BmXCynJNcCwGR3RtUuX3DL'}
            target="_blank"
            rel="noreferrer"
            className={styles.waBtn}
          >
            Join our WhatsApp Community ↗
          </a>
        </div>

      </div>
    </div>
  )
}
