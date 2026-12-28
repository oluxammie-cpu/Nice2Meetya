import { useState } from 'react'
import s from './Host.module.css'
import { host } from './api.js'

import { FORMATS } from '../lib/formats.js'

// The running order lives in one place (src/lib/formats.js) and the console at /host/live plays it.
// This tab is for getting ready: seat the room, save the links, read the plan.
export default function Tonight({ data, act }) {
  const links = data.edition.live_links || {}
  const seats = data.registrations.filter(r => r.status === 'paid').length
  const steps = FORMATS.reunion.cues
  const [open, setOpen] = useState(null)

  return <>
    <LiveRoom seats={seats} />
    <Links links={links} act={act} />
    <div className={s.follow}>
      <span><b>{seats}</b> confirmed for {data.edition.date_label}</span>
      <a className="btn btn-gold btn-sm" href="/host/live">Run the night</a>
    </div>
    <ul className={s.plan}>
      {steps.map((st, i) => (
        <li key={i} className={s.planRow}>
          <button className={s.planHead} onClick={() => setOpen(open === i ? null : i)}>
            <span className={s.planAt}>{st.at}</span>
            <span className={s.planTitle}>{st.title}</span>
            <span className={s.planArrow}>{open === i ? '−' : '+'}</span>
          </button>
          {open === i && <div className={s.planBody}>
            {st.music && <p className={s.liveMusic}>♪ {st.music}</p>}
            <Detail st={st} links={links} />
          </div>}
        </li>
      ))}
    </ul>
  </>
}

const LINK_LABEL = { playlist: 'Open playlist', menti_present: 'Open Mentimeter on the screen', menti_vote: 'Mentimeter vote link', afterroom: 'Open the afterroom' }

function Detail({ st, links = {} }) {
  const ready = (st.links || []).filter(k => links[k])
  return <>
    {ready.length > 0 && <div className={s.liveActions} style={{ marginTop: 0, marginBottom: 14 }}>
      {ready.map(k => <a key={k} className="btn btn-ghost btn-sm" href={links[k]} target="_blank" rel="noreferrer">{LINK_LABEL[k]}</a>)}
    </div>}
    {st.notes && <ul className={s.liveNotes}>{st.notes.map((n, k) => <li key={k}>{n}</li>)}</ul>}
    {st.prompt && <p className={s.livePrompt}>“{st.prompt}”</p>}
    {st.script && <><p className={s.count}>Say something like</p><p className={s.liveScript}>{st.script}</p></>}
    {st.list && <><p className={s.count}>{st.list.label}</p><ol className={s.liveList}>{st.list.items.map((n, k) => <li key={k}>{n}</li>)}</ol></>}
    {st.moments && <><p className={s.count}>The moments</p><ol className={s.liveList}>{st.moments.map((m, k) => <li key={k}>{m.h} · <i>{m.side ? 'pick a side' : m.guess ? 'guess the number' : 'talk'}</i></li>)}</ol></>}
  </>
}

function LiveRoom({ seats }) {
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState('')
  async function setup() {
    if (!window.confirm('Set up the live room? Edition VIII is archived as usual, and everyone who has paid is seated for tonight. Run it again later to add late payers.')) return
    setBusy(true); setMsg('')
    try {
      const r = await host('setup_live_room')
      setMsg(`${r.seated} seated in ${r.room.groups}${r.added ? ` (${r.added} just added)` : ''}. Guest code ${r.room.guest_code}.`)
    } catch (e) { setMsg(e.message) } finally { setBusy(false) }
  }
  return (
    <div className={s.chase}>
      <p className={s.chaseStep}>Live room</p>
      <p className={s.meta}>Seats everyone who has paid ({seats}) into tonight's groups, so phones show groups, spy missions and the commitment page. Run it again to add late payers.</p>
      <div className={s.pasteActions}>
        <button className="btn btn-gold btn-sm" disabled={busy} onClick={setup}>{busy ? 'Setting up…' : 'Set up the live room'}</button>
        <a className="btn btn-ghost btn-sm" href="/host/live">Open the console</a>
      </div>
      {msg && <p className={s.note}>{msg}</p>}
    </div>
  )
}

function Links({ links, act }) {
  const [f, setF] = useState({ playlist: '', menti_present: '', menti_vote: '', afterroom: '', ...links })
  const [saved, setSaved] = useState('')
  const up = k => e => setF({ ...f, [k]: e.target.value })
  const fields = [
    ['playlist', 'Playlist', 'Spotify, Apple Music or YouTube link'],
    ['menti_present', 'Mentimeter, for the screen', 'Presenter link'],
    ['menti_vote', 'Mentimeter, for phones', 'Voting link (menti.com/…)'],
    ['afterroom', 'WhatsApp afterroom', 'Group invite link'],
  ]
  async function save() { await act('save_live_links', { links: f }); setSaved('Saved'); setTimeout(() => setSaved(''), 1800) }
  return (
    <div className={s.chase}>
      <p className={s.chaseStep}>Links for the night</p>
      {fields.map(([k, label, ph]) => (
        <label key={k} className={s.f}><span>{label}</span><input className="input" type="url" placeholder={ph} value={f[k] || ''} onChange={up(k)} /></label>
      ))}
      <div className={s.pasteActions}>
        <button className="btn btn-gold btn-sm" onClick={save}>{saved || 'Save links'}</button>
      </div>
    </div>
  )
}
