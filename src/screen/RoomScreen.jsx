// The TV in the room. Open it once and leave it; it follows the host's evening page.
import { useEffect, useState } from 'react'
import { mine } from '../editions/api.js'
import s from './Room.module.css'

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
    if (v.tables) return <><div className={s.tables}>{v.tables.map(t => <section key={t.no}><p className={s.no}>{t.no}</p><div>{t.topic && <h2>{t.topic}</h2>}<p>{t.people.join(', ')}</p></div></section>)}</div>{v.question && <p className={s.question}>{v.question}</p>}</>
    if (v.pair) return <><div className={s.pair} key={v.no}><p>{v.pair[0]}</p><p>{v.pair[1]}</p></div><p className={s.sub}>Walk to the side you pick</p></>
    if (v.stage === 'dinner') return <><h1 className={s.big}>Dinner is served</h1><p className={s.sub}>One long table, so sit beside someone you haven't spoken to</p></>
    if (v.stage === 'closing') return <><h1 className={s.big}>One last question</h1><p className={s.sub}>It's on your phone, on your own page</p></>
    if (v.stage === 'done') return <><h1 className={s.big}>Thank you for coming</h1>{v.next && <p className={s.sub}>The next one is on {v.next}</p>}</>
    return <><h1 className={s.big}>{v.name}</h1>{v.about && <p className={s.question}>{v.about}</p>}<p className={s.sub}>Open your page and tap “I'm here”, then join a game</p></>
  }
  return <main className={s.page} onClick={full}>
    <p className={s.brand}>NICE2<span>MEETYA!</span></p>
    <div className={s.stage} key={v?.stage}>{v ? show() : <p className={s.sub}>{err || 'One moment'}</p>}</div>
    {v?.notice && <p className={s.notice}>{v.notice}</p>}
  </main>
}
