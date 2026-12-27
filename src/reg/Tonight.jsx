import { useEffect, useMemo, useState } from 'react'
import s from './Host.module.css'
import { host } from './api.js'

// The Reunion running order. Built backwards from how people should leave:
// relaxed, the new year on their mind, and waiting for 1 March.
// Drafts in Sam's voice; edit freely.

const THIS_OR_THAT = [
  ['Japa', 'Stay and build'],
  ['Detty December', 'Quiet December'],
  ['Resolutions', 'No resolutions'],
  ['Side hustle', 'One big bet'],
  ['Voice note', 'Call me'],
  ['Cook at home', 'Order in'],
  ['Early workout', 'Sleep in'],
  ['Traffic with good music', 'No traffic, total silence'],
]

const plan = (seats) => [
  {
    at: '4:00pm', mins: 120, title: 'Arrival',
    music: 'Mellow Afrobeats, highlife, neo-soul. Low.',
    feel: 'Easy and curious. Nothing scheduled.',
    notes: [
      'Before doors: set up the live room below, then open the live room tools and pick your spies; one per mission.',
      'Guest code REUNION26 on the screen. Everyone opens maisondeslesnobles.com, enters the code and finds their name; they see their group, and spies see their secret mission.',
      'Board games out on the tables, a nod to where we started.',
      'Word cloud on the screen: "One word for your 2026".',
      'Alumni walk their guests round; introduce first-timers to people from other editions.',
    ],
    links: ['playlist', 'menti_present'],
  },
  {
    at: '6:00pm', mins: 5, title: 'Welcome',
    music: 'Dip under your voice.',
    feel: 'Warm.',
    script: "Good evening, everyone, and thank you for showing up; for many of us 2026 was a lot, and getting here is its own small win. If you last came when this was a game night, welcome back; tonight you'll see what an evening with us looks like now. There's no programme to sit through - eat well, meet someone new and let your hair down. I'll only interrupt you a couple more times.",
  },
  {
    at: '6:05pm', mins: 45, title: 'Dinner and one Round',
    music: 'Warm, mid-volume.',
    feel: 'Real conversation.',
    notes: [
      'All food served at once.',
      'Everyone sits with their Round 1 group; each alumnus is with their guests.',
      'After mains, move to Round 2 in the live room tools. Half of each table moves; phones show the new group. Push the question as the prompt.',
    ],
    prompt: "What did 2026 teach you that you didn't sign up to learn?",
  },
  {
    at: '6:50pm', mins: 30, title: 'Spy missions and This or That',
    music: 'Up a notch; this is the peak.',
    feel: 'Laughter.',
    notes: [
      'Spies, reveal yourselves: ask who had a mission and let three or four tell theirs.',
      'Then This or That, 2026 edition. Turn on the vote in the live room tools so phones show it, and put Mentimeter on the screen.',
    ],
    list: { label: 'This or That', items: THIS_OR_THAT.map(([a, b]) => `${a}  or  ${b}`) },
    links: ['menti_present'],
  },
  {
    at: '7:20pm', mins: 20, title: 'Raise a glass',
    music: 'Off for each toast, a short sting between.',
    feel: 'Warm high.',
    notes: [
      'You go first and keep it short; that sets the length for everyone.',
      'Anyone can toast someone in the room or a win they are proud of. Stop at about ten.',
    ],
  },
  {
    at: '7:40pm', mins: 20, title: '2027 commitments',
    music: 'Softest of the night.',
    feel: 'Reflective.',
    notes: [
      'On the screen where they found their group, everyone taps Write my 2027 commitment and confirms their phone number.',
      'They finish "By next December, I will have…". It is locked on their phone; not even you can read it.',
      'Remind them to send themselves the key on WhatsApp when the page asks; that is how they open it again.',
      'Check-ins come at each quarterly edition, starting with Q1.',
    ],
  },
  {
    at: '8:00pm', mins: 10, title: 'Closing word',
    music: 'Silence for your words, then back in softly. No big song.',
    feel: 'Settled, and curious about March.',
    script: "Before we let the night go, thank you. Whatever 2026 asked of you, you made it here, and that counts for something. What you wrote tonight is yours alone; we'll check in on it at each edition and you'll look back on it next December. Our first edition of 2027 comes up in the first quarter, and seats open on the 1st of March; everyone in this room hears first, so keep an eye out. Stay as long as you like - the night is yours.",
  },
  {
    at: '8:10pm', mins: 0, title: 'Lounge and the door',
    music: 'Low and easy until the last person leaves.',
    feel: 'A deep exhale.',
    notes: [
      'Games stay out; no programme.',
      `At the door, every person leaves with the notebook and the invitation card: ${seats} of each.`,
      'Thank people by name as they go.',
    ],
    links: ['afterroom'],
  },
]

const KEY = 'n2my_tonight'
const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || null } catch { return null } }
const mm = ms => Math.max(0, Math.floor(ms / 60000))

export default function Tonight({ data, act }) {
  const links = data.edition.live_links || {}
  const seats = data.registrations.filter(r => r.status === 'paid').length
  const steps = useMemo(() => plan(seats), [seats])
  const [live, setLive] = useState(load) // { i, since }
  const [open, setOpen] = useState(null)
  const [now, setNow] = useState(Date.now())
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 15000); return () => clearInterval(t) }, [])
  useEffect(() => { try { live ? localStorage.setItem(KEY, JSON.stringify(live)) : localStorage.removeItem(KEY) } catch {} }, [live])

  const go = i => setLive(i < steps.length ? { i, since: Date.now() } : null)

  if (live) {
    const st = steps[live.i], next = steps[live.i + 1]
    const ran = mm(now - live.since), over = st.mins && ran > st.mins ? ran - st.mins : 0
    return (
      <div className={s.live}>
        <p className={s.liveStep}>Now · {live.i + 1} of {steps.length}</p>
        <h2 className={s.liveTitle}>{st.title}</h2>
        <p className={s.meta}>{ran} min in{st.mins ? ` of ${st.mins}` : ''}{over ? <b className={s.over}> · {over} min over</b> : ''}</p>
        <p className={s.liveMusic}>♪ {st.music}</p>
        <Detail st={st} links={links} />
        <div className={s.liveActions}>
          <button className="btn btn-gold" onClick={() => go(live.i + 1)}>{next ? `Next · ${next.title}` : 'End the night'}</button>
          {live.i > 0 && <button className="btn btn-ghost btn-sm" onClick={() => go(live.i - 1)}>Back</button>}
          <button className="btn btn-ghost btn-sm" onClick={() => setLive(null)}>Leave live mode</button>
        </div>
      </div>
    )
  }

  return <>
    <LiveRoom seats={seats} />
    <Links links={links} act={act} />
    <div className={s.follow}>
      <span><b>{seats}</b> confirmed for {data.edition.date_label}</span>
      <button className="btn btn-gold btn-sm" onClick={() => go(0)}>Start the night</button>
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
            <p className={s.liveMusic}>♪ {st.music}</p>
            <Detail st={st} links={links} />
            <button className="btn btn-ghost btn-sm" onClick={() => go(i)}>Start from here</button>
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
        <a className="btn btn-ghost btn-sm" href="/host">Live room tools</a>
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
