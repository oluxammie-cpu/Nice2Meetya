// Anyone may ask to come. The same page helps a member who has lost their link.
import { useState } from 'react'
import { ask } from '../editions/api.js'
import { Long } from '../me/Long.jsx'
import s from '../me/Me.module.css'

const Ask = ({ label, children }) => <label className={s.f}><span>{label}</span>{children}</label>
export default function JoinApp() {
  const [been, setBeen] = useState(null), [f, setF] = useState({ name: '', phone: '', work: '', through: '', website: '' }), [sent, setSent] = useState(false), [err, setErr] = useState(''), [busy, setBusy] = useState(false)
  const up = k => e => setF({ ...f, [k]: e.target.value }), first = f.name.trim().split(/\s+/)[0]
  async function send(e) {
    e.preventDefault(); setBusy(true); setErr('')
    try { await ask('ask_in', { ...f, been }); setSent(true); window.scrollTo(0, 0) } catch (x) { setErr(x.message) }
    setBusy(false)
  }
  return <main className={s.page}><div className={s.col}>
    <p className={s.brand}>NICE2<span>MEETYA!</span></p>
    {sent ? <><h1 className={s.h1}>Thank you, {first}.</h1><p className={s.body}>{been ? "We'll send your page to you on WhatsApp." : 'The convener will message you on WhatsApp to find a good time for a quick call.'}</p></>
      : <form onSubmit={send}>
        <h1 className={s.h2}>{been == null ? 'Have you attended before?' : been ? 'Good to have you back.' : "Let's get you a seat."}</h1>
        {been == null && <div className={s.two}>
          <button type="button" onClick={() => setBeen(true)}><b>Yes, I have</b>We'll send you your own page.</button>
          <button type="button" onClick={() => setBeen(false)}><b>No, it's my first time</b>We'd love to meet you.</button></div>}
        {been != null && <>
        <p className={s.body}>{been ? "Use the same number as last time and we'll send your page to you." : 'We keep the room small, so the convener speaks to everyone before their first evening.'}</p>
        <Ask label="Your name"><input className={s.input} autoComplete="name" value={f.name} onChange={up('name')} /></Ask>
        <Ask label="Your WhatsApp number"><input className={s.input} type="tel" autoComplete="tel" value={f.phone} onChange={up('phone')} /></Ask>
        {!been && <><Long label="What do you do?" value={f.work} onChange={up('work')} />
        <Ask label="How did you learn about Nice2Meetya!"><input className={s.input} value={f.through} onChange={up('through')} /></Ask></>}
        <input tabIndex={-1} autoComplete="off" aria-hidden="true" value={f.website} onChange={up('website')} style={{ position: 'absolute', left: -9999 }} />
        {err && <p className={s.err} role="alert">{err}</p>}
        <button className={s.main} disabled={busy || !f.name.trim() || !f.phone.trim()}>Send</button>
        <button type="button" className={s.plain} onClick={() => { setErr(''); setBeen(null) }}>Back</button></>}
      </form>}
  </div></main>
}
