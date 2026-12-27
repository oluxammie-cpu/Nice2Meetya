import { useEffect, useMemo, useState } from 'react'
import s from './Host.module.css'

// The Reunion running order. Built backwards from how people should leave:
// relaxed, the new year on their mind, and waiting for 1 March.
// Drafts in Sam's voice; edit freely.
const SPY_MISSIONS = [
  'Find someone who started something new in 2026 and get the whole story in under two minutes.',
  "Learn one person's plan for 2027 without telling them yours.",
  "Get someone you've never met to recommend a book, film or song that carried their year.",
  'Find out who in the room travelled the furthest this year.',
  'Introduce two people who should know each other, and walk away while they are still talking.',
  'Find someone who had a tough 2026 and make them laugh.',
  'Discover a skill someone picked up this year.',
  "Get a first-timer to tell you how they know the person who brought them.",
  'Find the person behind a word on the screen that surprised you, and ask about it.',
  "Learn someone's best decision of the year.",
  'Compliment three people on something specific; outfits do not count.',
  'Find someone who has been to more editions than you.',
]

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
      'Hand every arrival a sealed spy mission at the door.',
      'Board games out on the tables, a nod to where we started.',
      'Word cloud on the screen: "One word for your 2026".',
      'Alumni walk their guests round; introduce first-timers to people from other editions.',
    ],
    list: { label: 'Spy missions to print', items: SPY_MISSIONS },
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
      'After mains, call the Round: half of each table moves one table along, and the new tables take one question.',
    ],
    prompt: "What did 2026 teach you that you didn't sign up to learn?",
  },
  {
    at: '6:50pm', mins: 30, title: 'Spy missions and This or That',
    music: 'Up a notch; this is the peak.',
    feel: 'Laughter.',
    notes: [
      'Ask who completed their mission. Let three or four people tell theirs.',
      'Then This or That, 2026 edition: read each pair, people move or raise hands.',
    ],
    list: { label: 'This or That', items: THIS_OR_THAT.map(([a, b]) => `${a}  or  ${b}`) },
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
    at: '7:40pm', mins: 20, title: 'Sealed 2027 cards',
    music: 'Softest of the night.',
    feel: 'Reflective.',
    notes: [
      `Cards and envelopes on every table: ${seats} confirmed seats.`,
      'Card reads "By next December, I will have…". Name on the envelope, sealed, into the box.',
      'They come back out at The Reunion · 2027.',
    ],
  },
  {
    at: '8:00pm', mins: 10, title: 'Closing word',
    music: 'Silence for your words, then back in softly. No big song.',
    feel: 'Settled, and curious about March.',
    script: "Before we let the night go, thank you. Whatever 2026 asked of you, you made it here, and that counts for something. Your card is safe with us; we open them together next December. Our first edition of 2027 comes up in the first quarter, and seats open on the 1st of March; everyone in this room hears first, so keep an eye out. Stay as long as you like - the night is yours.",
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
  },
]

const KEY = 'n2my_tonight'
const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || null } catch { return null } }
const mm = ms => Math.max(0, Math.floor(ms / 60000))

export default function Tonight({ data }) {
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
        <Detail st={st} />
        <div className={s.liveActions}>
          <button className="btn btn-gold" onClick={() => go(live.i + 1)}>{next ? `Next · ${next.title}` : 'End the night'}</button>
          {live.i > 0 && <button className="btn btn-ghost btn-sm" onClick={() => go(live.i - 1)}>Back</button>}
          <button className="btn btn-ghost btn-sm" onClick={() => setLive(null)}>Leave live mode</button>
        </div>
      </div>
    )
  }

  return <>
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
            <Detail st={st} />
            <button className="btn btn-ghost btn-sm" onClick={() => go(i)}>Start from here</button>
          </div>}
        </li>
      ))}
    </ul>
  </>
}

function Detail({ st }) {
  return <>
    {st.notes && <ul className={s.liveNotes}>{st.notes.map((n, k) => <li key={k}>{n}</li>)}</ul>}
    {st.prompt && <p className={s.livePrompt}>“{st.prompt}”</p>}
    {st.script && <><p className={s.count}>Say something like</p><p className={s.liveScript}>{st.script}</p></>}
    {st.list && <><p className={s.count}>{st.list.label}</p><ol className={s.liveList}>{st.list.items.map((n, k) => <li key={k}>{n}</li>)}</ol></>}
  </>
}
