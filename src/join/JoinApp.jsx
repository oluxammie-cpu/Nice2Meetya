// Anyone may ask to come. The same page helps a member who has lost their link.
import { useState } from 'react'
import { ask } from '../editions/api.js'
import s from '../me/Me.module.css'

const Ask = ({ label, children }) => <label className={s.f}><span>{label}</span>{children}</label>
export default function JoinApp() {
  const [f, setF] = useState({ name: '', phone: '', work: '', through: '', website: '' }), [sent, setSent] = useState(false), [err, setErr] = useState(''), [busy, setBusy] = useState(false)
  const up = k => e => setF({ ...f, [k]: e.target.value }), first = f.name.trim().split(/\s+/)[0]
  async function send(e) {
    e.preventDefault(); setBusy(true); setErr('')
    try { await ask('ask_in', f); setSent(true); window.scrollTo(0, 0) } catch (x) { setErr(x.message) }
    setBusy(false)
  }
  return <main className={s.page}><div className={s.col}>
    <p className={s.brand}>NICE2<span>MEETYA!</span></p>
    {sent ? <><h1 className={s.h1}>Thank you, {first}.</h1><p className={s.body}>Sam will be in touch on WhatsApp. If you've been with us before, he'll send you your own page; if you're new, he'll give you a quick call first.</p></>
      : <form onSubmit={send}>
        <h1 className={s.h2}>Ask for a seat.</h1>
        <p className={s.body}>We keep the room small, so Sam speaks to everyone before their first evening. Been before? Use the same number and he'll send your page.</p>
        <Ask label="Your name"><input className={s.input} autoComplete="name" value={f.name} onChange={up('name')} /></Ask>
        <Ask label="Your WhatsApp number"><input className={s.input} type="tel" autoComplete="tel" value={f.phone} onChange={up('phone')} /></Ask>
        <Ask label="What do you do?"><input className={s.input} value={f.work} onChange={up('work')} /></Ask>
        <Ask label="Who told you about us?"><input className={s.input} value={f.through} onChange={up('through')} /></Ask>
        <input tabIndex={-1} autoComplete="off" aria-hidden="true" value={f.website} onChange={up('website')} style={{ position: 'absolute', left: -9999 }} />
        {err && <p className={s.err} role="alert">{err}</p>}
        <button className={s.main} disabled={busy || !f.name.trim() || !f.phone.trim()}>Send</button>
      </form>}
  </div></main>
}
