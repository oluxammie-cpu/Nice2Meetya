// Practice: the host's pages on a space of their own, with made-up guests.
import { useEffect, useState } from 'react'
import QRCode from 'qrcode'
import { Login } from '../reg/HostReg.jsx'
import { hostInvoke, useSignedIn } from './session.js'
import HostApp from './HostApp.jsx'
import h from '../reg/Host.module.css'
import p from '../people/People.module.css'
import s from './Rehearsal.module.css'

const PLAY = ['a member, coming tonight', 'new, coming tonight', "invited, hasn't reserved yet"]

function Join({ you, done }) {
  const [i, setI] = useState(0), [svg, setSvg] = useState(''), link = `${window.location.origin}/${you[i].crew ? 'crew' : 'me'}/${you[i].token}`
  useEffect(() => { QRCode.toString(link, { type: 'svg', margin: 1, color: { dark: '#1a1710', light: '#FFFFFF' } }).then(setSvg).catch(() => {}) }, [link])
  return <div className={s.join}>
    <label><span>Who will you be?</span><select value={i} onChange={e => setI(Number(e.target.value))}>{you.map((x, n) => <option key={x.token} value={n}>{x.name}, {x.crew ? 'on your crew' : PLAY[n]}</option>)}</select></label>
    <div className={s.qr} role="img" aria-label="Code to scan with a phone" dangerouslySetInnerHTML={{ __html: svg }} />
    <p>Scan this with another phone, or <a href={link} target="_blank" rel="noreferrer">open the page here</a>.</p>
    <button onClick={done}>Close</button>
  </div>
}

export default function Rehearsal() {
  const { authed, checking } = useSignedIn(), [v, setV] = useState(null), [err, setErr] = useState(''), [open, setOpen] = useState(''), [busy, setBusy] = useState(false)
  const load = (action, then) => { setBusy(true); setErr(''); hostInvoke('practice', { action }).then(r => { setV(r); then?.(r) }).catch(e => setErr(e.message)).finally(() => setBusy(false)) }
  useEffect(() => { if (authed) load('open') }, [authed])
  if (checking) return null
  if (!authed) return <div className={h.page}><Login redirect="/host" /></div>
  return <>
    <div className={s.bar}><div>
      <p><b>Practice.</b> The guests are made up, no money moves and no messages go out.</p>
      {v && !open && <nav><button onClick={() => setOpen('join')}>Join on a phone</button><button onClick={() => setOpen('again')}>Start again</button><a href="/host">Leave</a></nav>}
      {open === 'join' && <Join you={v.you} done={() => setOpen('')} />}
      {open === 'again' && <div className={s.again}><p>Clear everything you've done here and start with a new evening?</p><nav><button disabled={busy} onClick={() => load('restart', () => window.location.assign('/practice'))}>{busy ? 'One moment' : 'Start again'}</button><button disabled={busy} onClick={() => setOpen('')}>No, go back</button></nav></div>}
    </div></div>
    {err && <div className={h.page}><div className={h.col}><p className={p.err} role="alert">{err}</p><button className={p.second} onClick={() => load('open')}>Try again</button></div></div>}
    {!v ? !err && <p className={p.empty}>Setting up your evening</p>
      : !err && <HostApp first={window.location.pathname.split('/')[2] ? undefined : { place: 'editions', id: v.edition_id, tab: 'evening', n: 0 }} />}
  </>
}
