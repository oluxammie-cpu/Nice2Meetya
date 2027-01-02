// What one of the crew sees on their own phone: what to do now, and what comes next
import { useEffect, useState } from 'react'
import { invoke } from '../lib/backend.js'
import { longDate } from '../../supabase/functions/_shared/terms.ts'
import m from '../me/Me.module.css'
import s from './Crew.module.css'

const token = decodeURIComponent(window.location.pathname.split('/')[2] || '')
export default function CrewApp() {
  const [v, setV] = useState(null), [err, setErr] = useState(''), [busy, setBusy] = useState(false)
  const call = (action, x = {}) => invoke('crew', { token, action, ...x }).then(r => { setV(r); setErr('') }).catch(e => setErr(e.message))
  const act = async (...a) => { setBusy(true); await call(...a); setBusy(false) }
  useEffect(() => {
    call('load')
    const again = () => { if (!document.hidden) call('load') }, t = setInterval(again, 8000)
    document.addEventListener('visibilitychange', again)
    return () => { clearInterval(t); document.removeEventListener('visibilitychange', again) }
  }, [])
  // The tick shows at once; the server catches up
  const tick = t => { setV(x => ({ ...x, tasks: x.tasks.map(y => (y.key === t.key ? { ...y, done: !t.done } : y)) })); call('tick', { key: t.key, done: !t.done }) }
  return <main className={m.page}><div className={m.col}>
    <p className={m.brand}>NICE2<span>MEETYA!</span></p>
    {err && <p className={m.err} role="alert">{err}</p>}
    {v && !v.title && <><h1 className={m.h1}>Hello, {v.name}</h1><p className={m.by}>{v.job}</p>
      <p className={m.body}>{v.next ? `The next evening is on ${longDate(v.next.date)}${v.next.venue ? ` at ${v.next.venue}` : ''}. Open this page when you get there and it will show you what to do.` : "There's no evening coming up yet. This page will show you what to do on the day."}</p></>}
    {v?.title && <>
      <p className={s.who}>{v.name}, {v.job.toLowerCase()}</p>
      {v.notice && <p className={m.notice}>{v.notice}</p>}
      {!v.here && !v.over && <button className={m.main} style={{ marginBottom: 28 }} disabled={busy} onClick={() => act('here')}>I'm here</button>}
      <h1 className={m.h1}>{v.title}</h1>
      {v.room && <p className={m.by}>{v.room.in} of {v.room.of} guests are in</p>}
      {v.dinner && <p className={m.by}>Dinner at about {v.dinner}</p>}
      {v.tasks.length ? <ul className={s.list}>{v.tasks.map(t => <li key={t.key}><label><input type="checkbox" checked={t.done} onChange={() => tick(t)} /><span className={t.done ? s.done : ''}>{t.text}</span></label></li>)}</ul>
        : <p className={m.body}>Nothing for you here. Enjoy this part.</p>}
      {v.then && v.then.tasks.length > 0 && <section className={s.next}><h2>Next: {v.then.title.toLowerCase()}</h2>{v.then.tasks.map(t => <p key={t}>{t}</p>)}</section>}
      {v.over && <p className={m.body}>Thank you for tonight, {v.name}.</p>}
    </>}
  </div></main>
}
