// The production console: one person runs the whole evening from a tablet.
// Go plays the next cue; phones and the screen follow on their own.
import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase.js'
import { host } from '../reg/api.js'
import { FORMAT_LIST, FORMATS, formatOf, cuePatch, pollKey, momentKey, closest, fmtNum } from '../lib/formats.js'
import { usePollCounts } from '../lib/polls.js'
import c from './Console.module.css'

const clock = s => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
const LINK = { playlist: 'Open the playlist', menti_present: 'Open Mentimeter presenter', afterroom: 'Open the after-room', fishbowl: 'Open the Fishbowl page' }

export default function Console({ event, setEvent, guests, openSetup }) {
  const format = formatOf(event)
  const i = Math.min(event.current_phase || 0, format.cues.length - 1)
  const cue = format.cues[i], next = format.cues[i + 1]
  const [now, setNow] = useState(Date.now())
  const [links, setLinks] = useState({})
  const [adjust, setAdjust] = useState(false)
  const [say, setSay] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')

  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t) }, [])
  // Playlist and after-room links live on the Reunion page
  useEffect(() => { host('overview').then(o => setLinks(o.edition?.live_links || {})).catch(() => {}) }, [])
  useEffect(() => { // keep the tablet awake on its stand
    let lock = null
    navigator.wakeLock?.request('screen').then(l => { lock = l }).catch(() => {})
    return () => { lock?.release?.() }
  }, [])

  const all = {
    ...links,
    menti_present: event.menti_presenter_link || links.menti_present,
    afterroom: event.whatsapp_link || links.afterroom,
    fishbowl: '/fishbowl',
  }

  async function write(patch) {
    setBusy(true); setErr('')
    const { error } = await supabase.from('events').update(patch).eq('id', event.id)
    if (error) setErr('That did not reach the phones. Check the internet and try again.')
    else setEvent(e => ({ ...e, ...patch }))
    setBusy(false)
  }
  const go = k => write(cuePatch(format, k, event))
  function switchStyle(key) {
    if (key === format.key) return
    if (!window.confirm(`Switch tonight to ${FORMATS[key].name}? It starts again from the first step.`)) return
    write(cuePatch(FORMATS[key], 0, event))
  }

  const started = event.cue_started_at ? new Date(event.cue_started_at).getTime() : null
  const ran = started ? Math.max(0, Math.floor((now - started) / 60000)) : 0
  const over = cue.mins && ran > cue.mins ? ran - cue.mins : 0
  const left = event.timer_ends_at ? Math.max(0, Math.ceil((new Date(event.timer_ends_at) - now) / 1000)) : null
  const bump = m => write({ timer_ends_at: new Date(Math.max(now, event.timer_ends_at ? new Date(event.timer_ends_at).getTime() : now) + m * 60000).toISOString() })
  const ready = (cue.links || []).filter(k => all[k])
  const qi = event.poll_index || 0
  const mk = cue.moments ? momentKey(Math.min(qi, cue.moments.length - 1)) : null
  const pk = pollKey(cue, event) || mk
  const counts = usePollCounts(pk ? [pk] : [], 3000)
  const votes = pk ? Object.values(counts[pk] || {}).reduce((a, b) => a + b, 0) : 0
  const pairs = cue.poll?.kind === 'pairs' ? cue.poll.items : null

  return (
    <div className={c.wrap}>
      <header className={c.bar}>
        <span className={c.brand}>NICE2<b>MEETYA!</b></span>
        <select className={c.style} value={format.key} onChange={e => switchStyle(e.target.value)} aria-label="Style of evening">
          {FORMAT_LIST.map(f => <option key={f.key} value={f.key}>{f.name}</option>)}
        </select>
        <span className={c.fact}>Code <b>{event.guest_code}</b></span>
        <span className={c.fact}>{guests.length} guests</span>
        <span className={c.sp} />
        <a className={c.plain} href={`/screen?k=${(event.host_code || '').slice(0, 6)}`} target="_blank" rel="noreferrer" title="Open this on the TV or laptop">Screen: maisondeslesnobles.com/screen?k={(event.host_code || '').slice(0, 6)}</a>
        <button className={c.plain} onClick={openSetup}>Setup</button>
      </header>

      <main className={c.grid}>
        <section className={c.now}>
          <p className={c.eyebrow}>Now · {i + 1} of {format.cues.length}{cue.at ? ` · planned ${cue.at}` : ''}</p>
          <h1 className={c.title}>{cue.title}</h1>
          <p className={c.ran}>{started ? `${ran} min in${cue.mins ? ` of ${cue.mins}` : ''}` : 'Not started'}{over ? <b> · {over} min over</b> : null}</p>
          {cue.music && <p className={c.music}>♪ {cue.music}</p>}
          {ready.length > 0 && <div className={c.links}>{ready.map(k => <a key={k} className={c.link} href={all[k]} target="_blank" rel="noreferrer">{LINK[k]}</a>)}</div>}
          {cue.read && <Stories poll={cue.read} hostCode={event.host_code} k={qi} busy={busy} go={k => write({ poll_index: k })} />}
          {cue.moments && (() => { const mo = cue.moments[Math.min(qi, cue.moments.length - 1)]; return (
            <div className={c.story}>
              <p className={c.label}>Moment {Math.min(qi, cue.moments.length - 1) + 1} of {cue.moments.length} · {mo.m}</p>
              <p className={c.storyText}>{mo.h}</p>
              {mo.guess ? <>
                <p className={c.prompt} style={{ margin: '0 0 8px' }}>{mo.guess.ask}</p>
                <p className={c.ran} style={{ margin: '0 0 8px' }}>{votes} {votes === 1 ? 'guess' : 'guesses'} in · answer: <b style={{ color: 'var(--gold-light)' }}>{mo.guess.show}</b>{event.reveal && (() => { const w = closest(counts[pk], mo.guess.answer); return w ? <> · closest: {w.names.join(' and ')} ({fmtNum(w.v)})</> : null })()}</p>
                {event.reveal && <p className={c.prompt} style={{ margin: '0 0 12px' }}>Then: {mo.q}</p>}
              </> : <>
                <p className={c.prompt} style={{ margin: '0 0 12px' }}>{mo.q}</p>
                {mo.side && <p className={c.ran} style={{ margin: '0 0 8px' }}>{votes} {votes === 1 ? 'vote' : 'votes'}{votes ? ` · ${mo.side[0]} ${(counts[pk] || {}).a || 0}, ${mo.side[1]} ${(counts[pk] || {}).b || 0}` : ''}</p>}
              </>}
              <p className={c.ran} style={{ margin: '0 0 14px' }}>{mo.n}</p>
              <div className={c.row}>
                {qi > 0 && <button className={c.small} disabled={busy} onClick={() => write({ poll_index: qi - 1, reveal: false })}>Previous</button>}
                {mo.guess && !event.reveal && <button className={`${c.small} ${c.on}`} disabled={busy} onClick={() => write({ reveal: true })}>Reveal the answer</button>}
                {qi < cue.moments.length - 1 && <button className={`${c.small} ${mo.guess && !event.reveal ? '' : c.on}`} disabled={busy} onClick={() => write({ poll_index: qi + 1, reveal: false })}>Next moment</button>}
              </div>
            </div>) })()}
          {cue.moments && <>
            <p className={c.label}>All moments · tap one to jump to it</p>
            <ol className={c.mlist}>
              {cue.moments.map((x, k) => (
                <li key={k}><button className={k === qi ? c.mcur : k < qi ? c.mdone : ''} disabled={busy} onClick={() => write({ poll_index: k, reveal: false })}>
                  <span>{k + 1}</span>{x.h}<em>{x.side ? 'Pick a side' : x.guess ? 'Guess' : 'Talk'}</em>
                </button></li>
              ))}
            </ol>
          </>}
          {cue.script && <><p className={c.label}>Say something like</p><p className={c.script}>{cue.script}</p></>}
          {cue.prompt && <><p className={c.label}>On every phone and the screen</p><p className={c.prompt}>{cue.prompt}</p></>}
          {cue.list && <><p className={c.label}>{cue.list.label}</p><ol className={c.list}>{cue.list.items.map((t, k) => <li key={k}>{t}</li>)}</ol></>}
          {cue.notes && <ul className={c.notes}>{cue.notes.map((t, k) => <li key={k}>{t}</li>)}</ul>}
        </section>

        <aside className={c.side}>
          <div className={c.live}>
            <div className={c.state}>
              <span>Round <b>{event.current_round || 1}</b></span>
              <span>{cue.poll ? <>Vote <b>open on phones</b></> : event.menti_active ? <>Mentimeter <b>on phones</b></> : null}</span>
            </div>
            {left !== null && left > 0 ? (
              <div className={c.timer}>
                <span className={left <= 60 ? c.urgent : ''}>{clock(left)}</span>
                <div className={c.tbtns}>
                  <button onClick={() => bump(-5)} disabled={busy}>−5</button>
                  <button onClick={() => bump(5)} disabled={busy}>+5</button>
                  <button onClick={() => write({ timer_ends_at: null })} disabled={busy}>Stop</button>
                </div>
              </div>
            ) : <p className={c.quiet}>No timer running</p>}
          </div>

          {cue.poll && (
            <div className={c.live}>
              <p className={c.pollHead}>{pairs ? `Question ${qi + 1} of ${pairs.length} · ${votes} ${votes === 1 ? 'vote' : 'votes'}` : cue.poll.kind === 'story' ? `${votes} ${votes === 1 ? 'story' : 'stories'} in` : `${votes} ${votes === 1 ? 'vote' : 'votes'}`}</p>
              {cue.poll.kind !== 'story' && <p className={c.pollQ}>{pairs ? `${pairs[qi][0]} or ${pairs[qi][1]}?` : cue.poll.q}</p>}
              {pairs && <div className={c.row}>
                {qi > 0 && <button className={c.small} disabled={busy} onClick={() => write({ poll_index: qi - 1 })}>Previous</button>}
                {qi < pairs.length - 1 && <button className={`${c.small} ${c.on}`} disabled={busy} onClick={() => write({ poll_index: qi + 1 })}>Next question</button>}
              </div>}
            </div>
          )}

          {next ? (
            <button className={c.go} disabled={busy} onClick={() => go(i + 1)}>
              <span className={c.goLabel}>Go</span>
              <span className={c.goNext}>{next.title}</span>
            </button>
          ) : <p className={c.end}>Last step. Enjoy the room.</p>}
          {err && <p className={c.err}>{err}</p>}
          <div className={c.row}>
            {i > 0 && <button className={c.small} disabled={busy} onClick={() => go(i - 1)}>Back</button>}
            <button className={c.small} disabled={busy} onClick={() => go(i)}>Restart this step</button>
            <button className={c.small} onClick={() => setAdjust(!adjust)}>{adjust ? 'Close' : 'Adjust'}</button>
          </div>

          {adjust && (
            <div className={c.adjust}>
              <p className={c.label}>Round</p>
              <div className={c.row}>{[1, 2, 3].map(r => <button key={r} className={`${c.small} ${event.current_round === r ? c.on : ''}`} onClick={() => write({ current_round: r })}>{r}</button>)}</div>
              <p className={c.label}>Mentimeter button on phones</p>
              <div className={c.row}><button className={c.small} onClick={() => write({ menti_active: !event.menti_active })}>{event.menti_active ? 'Turn off' : 'Turn on'}</button></div>
              <p className={c.label}>Send a line to every phone and the screen</p>
              <textarea className={c.say} rows={2} value={say} onChange={e => setSay(e.target.value)} placeholder="Type, then send" />
              <div className={c.row}>
                <button className={c.small} disabled={!say.trim()} onClick={() => write({ current_prompt: say.trim() })}>Send</button>
                {event.current_prompt && <button className={c.small} onClick={() => write({ current_prompt: '' })}>Clear what's showing</button>}
              </div>
              <p className={c.label}>Jump to</p>
              <select className={c.jump} value={i} onChange={e => go(Number(e.target.value))}>
                {format.cues.map((q, k) => <option key={k} value={k}>{k + 1}. {q.title}</option>)}
              </select>
            </div>
          )}

          <ol className={c.order}>
            {format.cues.map((q, k) => <li key={k} className={k === i ? c.cur : k < i ? c.done : ''}><span>{q.at || ''}</span>{q.title}</li>)}
          </ol>
        </aside>
      </main>
    </div>
  )
}

// The 2026 stories, one at a time, in a fixed shuffled order shared with the screen and phones
function Stories({ poll, hostCode, k, go, busy }) {
  const [list, setList] = useState(null)
  async function pull() {
    const { data } = await supabase.rpc('poll_answers', { p_poll: poll, p_host: hostCode || '' })
    setList((data || []).map(r => r.answer))
  }
  useEffect(() => { pull() }, [poll]) // eslint-disable-line
  if (!list) return <p className={c.ran}>Loading the stories…</p>
  if (!list.length) return <><p className={c.label}>The stories</p><p className={c.ran}>None in yet. <button className={c.small} onClick={pull}>Check again</button></p></>
  const i = Math.min(k, list.length - 1)
  return (
    <div className={c.story}>
      <p className={c.label}>Story {i + 1} of {list.length} · on the screen and every phone</p>
      <p className={c.storyText}>{list[i]}</p>
      <div className={c.row}>
        {i > 0 && <button className={c.small} disabled={busy} onClick={() => go(i - 1)}>Previous</button>}
        {i < list.length - 1 && <button className={`${c.small} ${c.on}`} disabled={busy} onClick={() => go(i + 1)}>Next story</button>}
        <button className={c.small} onClick={pull}>Add late ones</button>
      </div>
    </div>
  )
}
