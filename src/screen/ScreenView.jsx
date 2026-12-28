// The projector. Open once, tap for full screen, then leave it alone: it follows the host's console.
import { useEffect, useState } from 'react'
import QRCode from 'qrcode'
import { supabase } from '../lib/supabase.js'
import { cueOf, formatOf, pollKey, pollKeys, cap, momentKey, closest, fmtNum } from '../lib/formats.js'
import { usePollCounts, useStory } from '../lib/polls.js'
import s from './Screen.module.css'

const SITE = 'maisondeslesnobles.com'
const clock = n => `${Math.floor(n / 60)}:${String(n % 60).padStart(2, '0')}`

function QR({ text }) {
  const [svg, setSvg] = useState('')
  useEffect(() => { QRCode.toString(text, { type: 'svg', margin: 1, color: { dark: '#0A0A0A', light: '#FFFFFF' } }).then(setSvg).catch(() => {}) }, [text])
  return <div className={s.qr} dangerouslySetInnerHTML={{ __html: svg }} />
}

function Cloud({ counts = {}, label }) {
  const words = Object.entries(counts).sort((a, b) => b[1] - a[1]).slice(0, 28)
  const max = words[0]?.[1] || 1
  return (
    <div className={s.cloudBox}>
      {label && <p className={s.eyebrow}>{label}</p>}
      <div className={s.cloud}>
        {words.length ? words.map(([w, n]) => (
          <span key={w} style={{ fontSize: `${1 + 2.4 * (n / max)}em`, opacity: 0.55 + 0.45 * (n / max) }}>{cap(w)}</span>
        )) : <span className={s.empty}>Waiting for the first word</span>}
      </div>
    </div>
  )
}

function Bars({ items, counts = {} }) {
  const total = items.reduce((t, _, j) => t + (counts[String(j)] || 0), 0)
  return (
    <div className={s.bars}>
      {items.map((t, j) => { const n = counts[String(j)] || 0, pc = total ? Math.round(100 * n / total) : 0; return (
        <div key={j} className={s.barRow}>
          <span className={s.barLabel}>{t}</span>
          <span className={s.barTrack}><i style={{ width: `${pc}%` }} /></span>
          <b>{pc}%</b>
        </div>) })}
      <p className={s.total}>{total} {total === 1 ? 'vote' : 'votes'}</p>
    </div>
  )
}

function ScreenPoll({ cue, ev }) {
  const p = cue.poll
  const key = pollKey(cue, ev)
  const counts = usePollCounts(pollKeys(cue, ev))
  if (p.kind === 'pairs') {
    const i = Math.min(ev.poll_index || 0, p.items.length - 1), pair = p.items[i], c = counts[key] || {}
    const a = c.a || 0, b = c.b || 0, t = a + b
    return (
      <div className={s.words} style={{ width: '100%' }}>
        <p className={s.eyebrow}>{cue.screen.head} · {i + 1} of {p.items.length}</p>
        <div className={s.pair} key={key}>
          {[[pair[0], a], [pair[1], b]].map(([label, n], j) => (
            <div key={j} className={`${s.side} ${t && n > t - n ? s.win : ''}`}>
              <p className={s.sideLabel}>{label}</p>
              <p className={s.sidePc}>{t ? Math.round(100 * n / t) : 0}%</p>
            </div>
          ))}
        </div>
        <p className={s.total}>{t} {t === 1 ? 'vote' : 'votes'} · vote on your phone</p>
      </div>
    )
  }
  if (p.kind === 'word') {
    const before = p.compare && formatOf(ev).cues.find(q => q.poll?.id === p.compare)
    return (
      <div className={s.words} style={{ width: '100%' }}>
        {cue.screen.head && <p className={s.eyebrow}>{cue.screen.head}</p>}
        <div className={before ? s.clouds : ''}>
          {before && <Cloud counts={counts[p.compare]} label={before.poll.q.replace(/^Your /, '')} />}
          <Cloud counts={counts[key]} label={before ? p.q.replace(/^Your /, '') : p.q} />
        </div>
      </div>
    )
  }
  return (
    <div className={s.words} style={{ width: '100%', maxWidth: 1300 }}>
      {cue.screen.head && <h1 className={s.head}>{cue.screen.head}</h1>}
      {cue.screen.sub && <p className={s.sub} style={{ marginTop: 0, marginBottom: '4vh' }}>{cue.screen.sub}</p>}
      <p className={s.eyebrow}>{p.q}</p>
      <Bars items={p.items} counts={counts[key]} />
    </div>
  )
}

function ScreenStory({ cue, ev }) {
  const st = useStory(cue.read, ev.poll_index || 0)
  return (
    <div className={s.words} key={st?.text || 'none'}>
      <p className={s.eyebrow}>{cue.screen.head}{st ? ` · ${Math.min((ev.poll_index || 0) + 1, st.total)} of ${st.total}` : ''}</p>
      {st ? <h1 className={s.prompt} style={{ fontStyle: 'normal' }}>“{st.text}”</h1> : <h1 className={s.big}>{cue.screen.head}</h1>}
      <p className={s.sub}>Guess first. The owner owns up after.</p>
    </div>
  )
}

function ScreenMoment({ cue, ev }) {
  const k = Math.min(ev.poll_index || 0, cue.moments.length - 1), mo = cue.moments[k], key = momentKey(k)
  const counts = usePollCounts(mo.side || mo.guess ? [key] : [])
  const c = counts[key] || {}
  const head = <><p className={s.eyebrow}>2026 · {mo.m}</p><h1 className={s.big} style={{ fontSize: mo.side || mo.guess ? 'clamp(36px, 4.2vw, 84px)' : 'clamp(48px, 6vw, 120px)' }}>{mo.h}</h1></>
  if (mo.side) {
    const a = c.a || 0, b = c.b || 0, t = a + b
    return (
      <div className={s.words} style={{ width: '100%' }} key={mo.h}>
        {head}
        <p className={s.sub} style={{ marginBottom: '4vh' }}>{mo.q}</p>
        <div className={s.pair}>
          {[[mo.side[0], a], [mo.side[1], b]].map(([label, n], j) => (
            <div key={j} className={`${s.side} ${t && n > t - n ? s.win : ''}`} style={{ padding: '4vh 2vw' }}>
              <p className={s.sideLabel} style={{ fontSize: 'clamp(26px, 3vw, 60px)' }}>{label}</p>
              <p className={s.sidePc} style={{ fontSize: 'clamp(54px, 7vw, 140px)' }}>{t ? Math.round(100 * n / t) : 0}%</p>
            </div>
          ))}
        </div>
        <p className={s.total}>{t} {t === 1 ? 'vote' : 'votes'} · pick a side on your phone</p>
      </div>
    )
  }
  if (mo.guess) {
    const n = Object.values(c).reduce((x, y) => x + y, 0), w = ev.reveal ? closest(c, mo.guess.answer) : null
    return (
      <div className={s.words} style={{ width: '100%' }} key={mo.h + (ev.reveal ? 'r' : '')}>
        {head}
        {ev.reveal ? <>
          <p className={s.code} style={{ margin: '5vh 0 2vh', whiteSpace: 'normal' }}>{mo.guess.show}</p>
          {w && <p className={s.sub}>Closest: <b>{w.names.join(' and ')}</b>, with {fmtNum(w.v)}</p>}
        </> : <>
          <p className={s.prompt} style={{ fontSize: 'clamp(26px, 3vw, 56px)', marginTop: '5vh', color: 'var(--gold-light)' }}>{mo.guess.ask}</p>
          <p className={s.total}>{n} {n === 1 ? 'guess' : 'guesses'} in · guess on your phone</p>
        </>}
      </div>
    )
  }
  return (
    <div className={s.words} key={mo.h}>
      {head}
      <p className={s.prompt} style={{ fontSize: 'clamp(26px, 3vw, 56px)', marginTop: '5vh', color: 'var(--gold-light)' }}>{mo.q}</p>
    </div>
  )
}

export default function ScreenView() {
  const [ev, setEv] = useState(null)
  const [missing, setMissing] = useState(false)
  const [now, setNow] = useState(Date.now())

  // The guest code is not public: the screen gets it with the short key in its link from the console
  const [code, setCode] = useState('')
  useEffect(() => {
    let k = new URLSearchParams(window.location.search).get('k')
    try { if (k) localStorage.setItem('n2my_screen_key', k); else k = localStorage.getItem('n2my_screen_key') } catch {}
    if (k) supabase.rpc('screen_code', { p_key: k }).then(({ data }) => setCode(data || ''))
  }, [ev?.id])

  async function load() {
    const { data } = await supabase.from('events')
      .select('id, edition, format, current_phase, current_prompt, timer_ends_at, menti_active, menti_link, menti_embed, whatsapp_link, poll_index, reveal')
      .eq('active', true).maybeSingle()
    setEv(data); setMissing(!data)
  }
  useEffect(() => {
    load()
    const ch = supabase.channel('screen-live')
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'events' }, p => {
        if (p.new.active === false) return load()
        setEv(e => (e && e.id === p.new.id ? { ...e, ...p.new } : e))
        if (p.new.active) load()
      })
      .subscribe()
    const poll = setInterval(load, 20000) // in case the venue Wi-Fi drops the live connection
    const tick = setInterval(() => setNow(Date.now()), 1000)
    let lock = null
    navigator.wakeLock?.request('screen').then(l => { lock = l }).catch(() => {})
    return () => { supabase.removeChannel(ch); clearInterval(poll); clearInterval(tick); lock?.release?.() }
  }, [])

  const full = () => { if (!document.fullscreenElement) document.documentElement.requestFullscreen?.().catch(() => {}) }

  if (!ev) return <div className={s.page} onClick={full}><p className={s.wait}>{missing ? 'Waiting for tonight to be set up.' : 'One moment'}</p></div>

  const cue = cueOf(ev)
  const kind = cue.screen?.kind || 'words'
  const left = ev.timer_ends_at ? Math.max(0, Math.ceil((new Date(ev.timer_ends_at) - now) / 1000)) : 0
  const mentiCode = (ev.menti_link || '').replace(/^https?:\/\/(www\.)?menti\.com\/?/, '')
  const prompt = ev.current_prompt

  return (
    <div className={s.page} onClick={full}>
      <header className={s.top}>
        <span className={s.brand}>NICE2<b>MEETYA!</b></span>
        {left > 0 && <span className={`${s.timer} ${left <= 60 ? s.urgent : ''}`}>{clock(left)}</span>}
      </header>

      <main className={s.stage} key={`${ev.format}-${ev.current_phase}`}>
        {kind === 'join' && (
          <div className={s.join}>
            <div>
              <h1 className={s.head}>{cue.screen.head || 'Welcome'}</h1>
              <p className={s.step}>Scan the code, or go to <b>{SITE}</b></p>
              <p className={s.step}>Tonight's code</p>
              {code ? <p className={s.code}>{code}</p> : <p className={s.step}>Open this screen from the Screen link on the host's console to show the code.</p>}
              <p className={s.step}>Then find your name to see your group</p>
              {ev.menti_active && mentiCode && <p className={s.aside}>And give us your year in one word: menti.com · {mentiCode}</p>}
            </div>
            {code && <QR text={`https://${SITE}/?code=${encodeURIComponent(code)}`} />}
          </div>
        )}

        {kind === 'words' && (
          <div className={s.words}>
            <h1 className={s.big}>{cue.screen.head || cue.title}</h1>
            {cue.screen.sub && <p className={s.sub}>{cue.screen.sub}</p>}
          </div>
        )}

        {kind === 'prompt' && (
          <div className={s.words}>
            <p className={s.eyebrow}>{cue.screen.head || cue.title}</p>
            {prompt ? <h1 className={s.prompt}>{prompt}</h1> : <h1 className={s.big}>{cue.title}</h1>}
            {cue.screen.sub && <p className={s.sub}>{cue.screen.sub}</p>}
          </div>
        )}

        {kind === 'poll' && cue.poll && <ScreenPoll cue={cue} ev={ev} />}

        {kind === 'moment' && cue.moments && <ScreenMoment cue={cue} ev={ev} />}

        {kind === 'story' && <ScreenStory cue={cue} ev={ev} />}

        {kind === 'menti' && (ev.menti_embed ? (
          <iframe className={s.embed} src={ev.menti_embed} title="Mentimeter" allow="fullscreen" />
        ) : (
          <div className={s.join}>
            <div>
              <h1 className={s.head}>{cue.screen.head || 'Vote on your phone'}</h1>
              <p className={s.step}>Open <b>menti.com</b> and enter</p>
              <p className={s.code}>{mentiCode.replace(/^(\d{4})(\d{4})$/, '$1 $2') || '—'}</p>
              <p className={s.step}>or tap the vote button on your N2MY page</p>
            </div>
            {ev.menti_link && <QR text={ev.menti_link} />}
          </div>
        ))}

        {kind === 'commit' && (
          <div className={s.words}>
            <h1 className={s.big}>By next December, I will have…</h1>
            <p className={s.sub}>On your phone, where you found your group, tap <b>Write my 2027 commitment</b>.</p>
            <p className={s.sub}>It locks on your phone before it's saved. Nobody else can read it, not even us.</p>
          </div>
        )}

        {kind === 'close' && (
          <div className={s.join}>
            <div>
              <h1 className={s.head}>Thank you</h1>
              <p className={s.sub}>See you in Q1. Seats open on 1 March, and you hear first.</p>
              {ev.whatsapp_link && <p className={s.step}>Scan to join the after-room on WhatsApp</p>}
            </div>
            {ev.whatsapp_link && <QR text={ev.whatsapp_link} />}
          </div>
        )}
      </main>

      {prompt && kind !== 'prompt' && <footer className={s.band}>{prompt}</footer>}
    </div>
  )
}
