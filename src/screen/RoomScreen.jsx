// The TV in the room. Open it once and leave it; it follows the host's evening page.
import { useEffect, useState } from 'react'
import { mine } from '../editions/api.js'
import QRCode from 'qrcode'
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

export default function RoomScreen({ roomKey = window.location.pathname.split('/')[2] || '' }) {
  const [v, setV] = useState(null), [err, setErr] = useState('')
  useEffect(() => {
    let live = true, lock = null
    const pull = () => mine('', 'screen', { key: roomKey }).then(r => { if (live) { setV(r); setErr('') } }).catch(e => { if (live) setErr(e.message) })
    pull()
    const t = setInterval(pull, 4000)
    navigator.wakeLock?.request('screen').then(l => { if (live) lock = l; else l.release() }).catch(() => {})
    return () => { live = false; clearInterval(t); lock?.release?.() }
  }, [roomKey])
  const full = () => { if (!document.fullscreenElement) document.documentElement.requestFullscreen?.().catch(() => {}) }
  const show = () => {
    if (v.embed) return <iframe className={s.embed} src={v.embed} title="Mentimeter results" allow="fullscreen" />
    if (v.menti) return <><h1 className={s.big}>Vote on your phone</h1><QR link={v.menti} /><p className={s.sub}>Scan this, or tap the button on your page</p></>
    if (v.tables) return <><div className={s.tables}>{v.tables.map(t => <section key={t.no}><p className={s.no}>{t.no}</p><div>{t.topic && <h2>{t.topic}</h2>}<p>{t.people.join(', ')}</p></div></section>)}</div>{v.question && <p className={s.question}>{v.question}</p>}</>
    if (v.pair) return <><div className={s.pair} key={v.no}><p>{v.pair[0]}</p><p>{v.pair[1]}</p></div><p className={s.sub}>Walk to the side you pick</p></>
    if (v.stage === 'dinner') return <><h1 className={s.big}>Dinner is served</h1><p className={s.sub}>One long table, so sit beside someone you haven't spoken to</p></>
    if (v.stage === 'closing') return <><h1 className={s.big}>One last question</h1><p className={s.sub}>It's on your phone, on your own page</p></>
    if (v.stage === 'done') return <><h1 className={s.big}>Thank you for coming</h1>{v.next && <p className={s.sub}>The next one is on {v.next}</p>}{v.afterroom && <><QR link={v.afterroom} /><p className={s.sub}>Scan to join the after-room on WhatsApp</p></>}</>
    return <><h1 className={s.big}>{v.name}</h1>{v.about && <p className={s.question}>{v.about}</p>}<p className={s.sub}>Open your page and tap “I'm here”, then join a game</p></>
  }
  return <main className={s.page} onClick={full}>
    <header className={s.top}><p className={s.brand}>NICE2<span>MEETYA!</span></p>{v?.ends && <Countdown key={v.ends} ends={v.ends} />}</header>
    <div className={s.stage} key={`${v?.stage}${v?.menti ? 'vote' : ''}`}>{v ? show() : <p className={s.sub}>{err || 'One moment'}</p>}</div>
    {v?.notice && <p className={s.notice}>{v.notice}</p>}
  </main>
}
