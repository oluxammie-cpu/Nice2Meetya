// The TV in the room. Open it once and leave it; it follows the host's evening page.
import { useEffect, useState } from 'react'
import QRCode from 'qrcode'
import { ask as call } from '../editions/api.js'
import s from './Room.module.css'

function QR({ link }) {
  const [svg, setSvg] = useState('')
  useEffect(() => { QRCode.toString(link, { type: 'svg', margin: 1, color: { dark: '#0A0A0A', light: '#FFFFFF' } }).then(setSvg).catch(() => {}) }, [link])
  return <div className={s.qr} dangerouslySetInnerHTML={{ __html: svg }} />
}
function Countdown({ ends }) {
  const [now, setNow] = useState(Date.now()), left = Math.ceil((Date.parse(ends) - now) / 1000)
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 500); return () => clearInterval(t) }, [])
  return left > 0 ? <span className={left <= 60 ? s.last : s.clock}>{Math.floor(left / 60)}:{String(left % 60).padStart(2, '0')}</span> : null
}
const votes = n => `${n} ${n === 1 ? 'vote' : 'votes'}`

function Asked({ v }) {
  const a = v.ask, total = (v.split || []).reduce((x, y) => x + y, 0), pc = n => (total ? Math.round(100 * n / total) : 0)
  if (a.kind === 'word') {
    const most = v.words?.[0]?.[1] || 1
    return <><h1 className={s.ask}>{a.q}</h1>{v.words?.length ? <div className={s.cloud}>{v.words.map(([w, n]) => <span key={w} style={{ fontSize: `${1 + 1.6 * (n / most)}em` }}>{w}</span>)}</div> : <p className={s.sub}>Send yours from your phone</p>}</>
  }
  return <>
    {a.head && <h1 className={s.head}>{a.head}</h1>}
    {a.shown && <><p className={s.shown}>{a.shown}</p>{v.closest?.length > 0 && <p className={s.sub}>Closest: {v.closest.join(' and ')}</p>}</>}
    {(a.head || a.key.startsWith('ask')) && <p className={s.question}>{a.q}</p>}
    {a.kind === 'choice' && a.options.length === 2 && <div className={s.pair} key={a.key}>{a.options.map((o, i) => <div key={o} className={v.split[i] * 2 > total ? s.ahead : ''}><p>{o}</p><b>{pc(v.split[i])}%</b></div>)}</div>}
    {a.kind === 'choice' && a.options.length > 2 && <div className={s.bars}>{a.options.map((o, i) => <div key={o}><p>{o}</p><span><i style={{ width: `${pc(v.split[i])}%` }} /></span><b>{pc(v.split[i])}%</b></div>)}</div>}
    {a.kind === 'choice' && <p className={s.sub}>{total ? votes(total) : 'Vote on your phone'}</p>}
    {a.kind === 'guess' && <p className={s.sub}>{v.count ? `${v.count} ${v.count === 1 ? 'guess' : 'guesses'} in` : 'Guess on your phone'}</p>}
  </>
}

const WORDS = {
  dinner: ['Dinner is served', "Sit beside someone you haven't spoken to"], closing: ['One last question', "It's on your phone, on your own page"],
  fishbowl: ['Fishbowl', 'Round one, describe it. Round two, one word only. Round three, act it out.'],
}
export default function RoomScreen({ roomKey = window.location.pathname.split('/')[2] || '' }) {
  const [v, setV] = useState(null), [err, setErr] = useState('')
  useEffect(() => {
    let live = true, lock = null
    const pull = () => call('screen', { key: roomKey }).then(r => { if (live) { setV(r); setErr('') } }).catch(e => { if (live) setErr(e.message) })
    pull()
    const t = setInterval(pull, 3000)
    navigator.wakeLock?.request('screen').then(l => { if (live) lock = l; else l.release() }).catch(() => {})
    return () => { live = false; clearInterval(t); lock?.release?.() }
  }, [roomKey])
  const full = () => { if (!document.fullscreenElement) document.documentElement.requestFullscreen?.().catch(() => {}) }
  const show = () => {
    if (v.ask) return <Asked v={v} />
    if (v.tables) return <><div className={s.tables}>{v.tables.map(t => <section key={t.no}><p className={s.no}>{t.no}</p><div>{t.topic && <h2>{t.topic}</h2>}<p>{t.people.join(', ')}</p></div></section>)}</div>{v.question && <p className={s.question}>{v.question}</p>}</>
    if (v.stage === 'stories') return <><p className={s.question} key={v.no}>{v.reading ? `“${v.reading}”` : 'Whose story is this?'}</p><p className={s.sub}>Guess first; the owner owns up after</p></>
    if (v.stage === 'toast') return <><h1 className={s.big}>Raise a glass</h1>{v.say && <p className={s.question}>{v.say}</p>}</>
    if (v.stage === 'promise') return <><h1 className={s.big}>{v.lead || 'I will…'}</h1><p className={s.sub}>Finish it on your phone. It's locked before it leaves you, so nobody else can read it.</p></>
    if (v.stage === 'done') return <><h1 className={s.big}>That's a wrap</h1><p className={s.question}>Thank you for coming</p>{v.next && <p className={s.sub}>The next one is on {v.next}</p>}{v.afterroom && <><QR link={v.afterroom} /><p className={s.sub}>Scan to join the after-room on WhatsApp</p></>}</>
    if (WORDS[v.stage]) return <><h1 className={s.big}>{WORDS[v.stage][0]}</h1><p className={s.sub}>{WORDS[v.stage][1]}</p></>
    return <><h1 className={s.big}>{v.name}</h1>{v.about && <p className={s.question}>{v.about}</p>}<p className={s.sub}>Open your page and tap “I'm here”, then join a game</p></>
  }
  return <main className={s.page} onClick={full}>
    <header className={s.top}><p className={s.brand}>NICE2<span>MEETYA!</span></p>{v?.ends && <Countdown key={v.ends} ends={v.ends} />}</header>
    <div className={s.stage} key={`${v?.stage}${v?.ask?.key || ''}`}>{v ? show() : <p className={s.sub}>{err || 'One moment'}</p>}</div>
    {['tables', 'topics', 'dinner', 'stories', 'toast'].includes(v?.stage) && !v.ask && !v.notice && <p className={s.away}>Phones away, please</p>}
    {v?.notice && <p className={s.notice}>{v.notice}</p>}
  </main>
}
