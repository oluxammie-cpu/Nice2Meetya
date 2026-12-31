// A guest's own page: the invitation, the seat, paying as it suits them, and what to know before the evening.
import { useEffect, useRef, useState } from 'react'
import { waLink } from '../lib/wa.js'
import { PRACTICE, PRETEND, REHEARSAL, invoke } from '../lib/backend.js'
import { mine } from '../editions/api.js'
import { pageLink } from '../people/lib.js'
import { Tonight, Met, Coffee, Suggest, Sharing, Commitment } from './Evening.jsx'
import { longDate, dayMonth, naira, cardFee, halfOf, lagosToday } from '../../supabase/functions/_shared/terms.ts'
import { Long } from './Long.jsx'
import s from './Me.module.css'

const Chair = () => <svg className={s.chair} viewBox="75 0 192 176" role="img" aria-label="A single gold chair"><ellipse cx="171" cy="164" rx="96" ry="9" fill="#C9A84C" opacity=".13" /><path d="M139 98 L134 163 M203 98 L208 163" stroke="#8F7433" strokeWidth="6" strokeLinecap="round" /><path d="M150 112 L148 152 M192 112 L194 152" stroke="#5E4C22" strokeWidth="5" strokeLinecap="round" /><path d="M139 92 C134 60 133 34 141 18 C146 8 196 8 201 18 C209 34 208 60 203 92 Z" fill="#C9A84C" /><path d="M150 88 C146 62 145 40 151 27 C155 20 187 20 191 27 C197 40 196 62 192 88 Z" fill="#B3933F" /><path d="M129 97 C129 86 137 83 147 83 L195 83 C205 83 213 86 213 97 C213 109 206 112 196 112 L146 112 C136 112 129 109 129 97 Z" fill="#E0C06A" /></svg>
const Facts = ({ rows }) => rows.some(r => r[1]) && <dl className={s.facts}>{rows.filter(r => r[1]).map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
const Ask = ({ label, children }) => <label className={s.f}><span>{label}</span>{children}</label>

// How much to pay now. Used for the first payment and every one after it.
function Amount({ v, pay, busy }) {
  const paid = v.booking?.paid || 0, left = v.edition.price - paid, half = halfOf(v.edition.price) - paid // the first milestone
  const choices = [...new Set([v.least, half, left].filter(x => x >= v.least && x <= left))].sort((a, b) => a - b)
  const [pick, setPick] = useState(String(choices[0])), [other, setOther] = useState(''), [email, setEmail] = useState('')
  const amount = pick === 'other' ? Number(other) * 100 : Number(pick)
  const name = x => (x === left ? `${naira(x)}, ${paid ? "all that's left" : 'everything'}` : x === half ? `${naira(x)}, ${paid ? 'which covers you' : 'then nothing'} until ${longDate(v.deadlines.full)}` : naira(x))
  return <>
    <Ask label="Pay now"><select className={s.input} value={pick} onChange={e => setPick(e.target.value)}>
      {choices.map(x => <option key={x} value={x}>{name(x)}</option>)}{v.least < left && <option value="other">Another amount</option>}
    </select></Ask>
    {pick === 'other' && <Ask label={`Between ${naira(v.least)} and ${naira(left)}`}><input className={s.input} inputMode="numeric" autoFocus value={other && Number(other).toLocaleString('en-NG')} onChange={e => setOther(e.target.value.replace(/\D/g, '').slice(0, 8))} /></Ask>}
    {!v.hasEmail && <Ask label="Your email, for the receipt"><input className={s.input} type="email" autoComplete="email" value={email} onChange={e => setEmail(e.target.value)} /></Ask>}
    <button className={s.main} disabled={busy || !(amount >= v.least && amount <= left) || (!v.hasEmail && !email.trim())} onClick={() => pay(amount, email)}>{busy ? 'One moment' : amount ? `Pay ${naira(amount + cardFee(amount))}` : 'Pay'}</button>
    {amount > 0 && <p className={s.small}>Includes a {naira(cardFee(amount))} card fee</p>}
  </>
}

function Rules({ v, today }) {
  const d = v.deadlines, full = v.least >= v.edition.price
  return <>
    {!full && <p className={s.body}>Pay the rest as it suits you{today < d.half ? `; ${naira(halfOf(v.edition.price))} of it on or before ${longDate(d.half)}, and all of it` : ','} on or before {longDate(d.full)}.</p>}
    <p className={s.body}>{today <= d.move && v.next.length > 0
      ? `If something comes up, reach out on or before ${longDate(d.move)} and you can move your money once, to a later edition, so you don't forfeit it. After that we can't refund it, but a friend can have your seat.`
      : "If something comes up, reach out before the day so a friend can have your seat and you don't forfeit what you've paid. We can't refund it because the food is booked."}</p>
  </>
}

const STARTS = [
  ['Someone you should meet will be there:', 'a school owner who has just been through what you are planning.'],
  ['I thought of you because', 'you said you were tired of only talking shop.'],
  ['The last time I went,', 'I sat beside a stranger who is now my lawyer.'],
  ['You would enjoy this because', 'you can talk to anybody there, and the food is good.'],
]
function Give({ v, act, back }) {
  const [name, setName] = useState(''), [phone, setPhone] = useState(''), [start, setStart] = useState(0), [rest, setRest] = useState('')
  const line = `${STARTS[start][0]} ${rest.trim()}`, who = name.trim().split(/\s+/)[0]
  return <>
    <h1 className={s.h2}>Who fits the room, {v.first}?</h1>
    <p className={s.body}>{v.give.left === 1 ? 'You can invite one person, so make it someone the rest of us should meet.' : `You can invite ${v.give.left} people, so make it those the rest of us should meet.`}</p>
    <Ask label="Their name"><input className={s.input} value={name} onChange={e => setName(e.target.value)} /></Ask>
    <Ask label="Their WhatsApp number"><input className={s.input} type="tel" value={phone} onChange={e => setPhone(e.target.value)} /></Ask>
    <p className={s.body}>The seat is {naira(v.edition.guest_price)}, dinner included. Do mention it to {who || 'them'}.</p>
    <Ask label={`Tell ${who || 'them'} why. Start with one of these`}><select className={s.input} value={start} onChange={e => setStart(Number(e.target.value))}>{STARTS.map(([t], i) => <option key={t} value={i}>{t}</option>)}</select></Ask>
    <textarea className={s.input} aria-label="Finish the line in your own words" rows={3} maxLength={140} placeholder={STARTS[start][1]} value={rest} onChange={e => setRest(e.target.value)} />
    {rest.trim() && <><p className={s.label}>{who || 'They'} will see</p><div className={s.quoteBox}><p className={s.quote}>“{line}”</p></div></>}
    <button className={s.main} disabled={!who || !phone.trim() || !rest.trim()} onClick={() => act('give', { name, phone, line })}>Invite {who || 'them'}</button>
    <button className={s.plain} onClick={back}>Back</button>
  </>
}

function Gave({ g, passed, back }) {
  const words = passed ? `Hi ${g.name}, I can't make Nice2Meetya! this time, so I'd love you to have my seat; it's paid for. Everything you need is here: ${pageLink(g.token)}` : `Hi ${g.name}, I'd love you to come with me to this. I've kept a seat for you here: ${pageLink(g.token)}`
  return <>
    <h1 className={s.h1}>{passed ? `Your seat is ${g.name}'s now.` : `${g.name} has a seat.`}</h1>
    {g.token ? <>
      <p className={s.body}>Send {g.name} the link yourself; it means more coming from you.</p>
      <a className={s.main} href={PRETEND ? undefined : waLink(words, g.phone)} target="_blank" rel="noreferrer">Send on WhatsApp</a>
    </> : <p className={s.body}>{g.name} is already on our list, so we'll send them the link.</p>}
    <button className={s.plain} onClick={back}>Back to my page</button>
  </>
}

function Questions({ v, act, back }) {
  const buffet = v.edition.serving !== 'choose', [f, setF] = useState({ work: v.card.story || '', help: '', meet: '', share: '', ...(buffet ? { diet: v.booking.diet } : {}) }), up = k => e => setF({ ...f, [k]: e.target.value })
  return <>
    <h1 className={s.h2}>Your seat is reserved. Tell us a bit about yourself.</h1>
    <Long label="What do you do?" value={f.work} onChange={up('work')} />
    <Long label="What do your friends and contacts always call you for?" value={f.help} onChange={up('help')} />
    <Long label="Who would you like to meet?" value={f.meet} onChange={up('meet')} />
    {buffet && <Ask label="Anything you don't eat? We'll tell the kitchen."><input className={s.input} maxLength={200} value={f.diet} onChange={up('diet')} /></Ask>}
    <Ask label="Afterwards, everyone you shared a table with can find you on their own page. What should it show?"><select className={s.input} value={f.share} onChange={up('share')}><option value="">Choose one</option><option value="all">My name, work and WhatsApp</option><option value="work">My name and work</option><option value="none">Nothing</option></select></Ask>
    <button className={s.main} disabled={!f.share} onClick={() => act('answers', f)}>Done</button>
    <button className={s.plain} onClick={back}>Later</button>
  </>
}

const Menu = ({ mains }) => <ul className={s.dishes}>{mains.map(m => <li key={m.name}><b>{m.name}</b>{m.note && <span>{m.note}</span>}</li>)}</ul>
function Dinner({ v, act, back }) {
  const [main, setMain] = useState(v.booking.main), [diet, setDiet] = useState(v.booking.diet)
  if (v.edition.serving !== 'choose') return <>
    <h1 className={s.h2}>What's for dinner</h1>
    <p className={s.body}>It's a buffet, so take what you like and go back for more.</p><Menu mains={v.edition.mains} />
    {v.booking.canChoose ? <><Ask label="Anything you don't eat? We'll tell the kitchen."><input className={s.input} maxLength={200} value={diet} onChange={e => setDiet(e.target.value)} /></Ask>
      <button className={s.main} disabled={diet === v.booking.diet} onClick={() => act('dinner', { diet })}>Save</button></> : diet && <p className={s.body}>The kitchen knows you don't eat: {diet}</p>}
    <button className={s.plain} onClick={back}>Back</button></>
  if (!v.booking.canChoose) return <><h1 className={s.h2}>Your dinner</h1><p className={s.body}>{main ? `${main}. The kitchen has the orders now.` : "The kitchen has the orders now, so we'll choose something good for you."}</p><button className={s.plain} onClick={back}>Back</button></>
  return <>
    <h1 className={s.h2}>What would you like for dinner?</h1>
    <p className={s.body}>You can change your mind until {longDate(v.deadlines.full)}.</p>
    <div className={s.menu} role="group" aria-label="Mains">{v.edition.mains.map(m => <button key={m.name} aria-pressed={main === m.name} onClick={() => setMain(m.name)}><b>{m.name}</b>{m.note && <span>{m.note}</span>}</button>)}</div>
    <Ask label="Anything you don't eat? We'll tell the kitchen."><input className={s.input} maxLength={200} value={diet} onChange={e => setDiet(e.target.value)} /></Ask>
    <button className={s.main} disabled={!main} onClick={() => act('dinner', { main, diet })}>That's mine</button>
    <button className={s.plain} onClick={back}>Later</button>
  </>
}

function Prepare({ v, act, back }) {
  const [topic, setTopic] = useState(v.booking.topic), [ask, setAsk] = useState(v.booking.ask)
  return <>
    <h1 className={s.h2}>Two things before the evening, {v.first}.</h1>
    <Ask label="What would you love to talk about with good people?"><textarea className={s.input} rows={3} value={topic} onChange={e => setTopic(e.target.value)} /></Ask>
    <Ask label="Is there anything someone in the room could help you with?"><textarea className={s.input} rows={3} value={ask} onChange={e => setAsk(e.target.value)} /></Ask>
    <p className={s.body}>A contact, some advice, a second opinion; anything but money. We read a few out at dinner, with your name, so the right person can find you. If nothing comes to mind, leave it empty.</p>
    <button className={s.main} onClick={() => act('prepare', { topic, ask })}>Done</button>
    <button className={s.plain} onClick={back}>Back</button>
  </>
}

function Change({ v, act, back }) {
  const [to, setTo] = useState(''), [name, setName] = useState(''), [phone, setPhone] = useState('')
  return <>
    <h1 className={s.h2}>Life happens, {v.first}.</h1>
    {v.booking.canMove && <>
      <p className={s.body}>You can move the {naira(v.booking.paid)} you've paid to a later edition. You can do this once, on or before {longDate(v.deadlines.move)}.</p>
      <Ask label="Move it to"><select className={s.input} value={to} onChange={e => setTo(e.target.value)}><option value="">Choose a date</option>{v.next.map(e => <option key={e.id} value={e.id}>{longDate(e.date)}{e.venue ? `, ${e.venue}` : ''}</option>)}</select></Ask>
      <button className={s.main} disabled={!to} onClick={() => act('move', { edition_id: to })}>Move my seat</button>
      <p className={s.or}>or give your seat to a friend</p>
    </>}
    {!v.booking.canMove && <p className={s.body}>You can give your seat to a friend, with everything you've paid.</p>}
    {v.booking.passLeft > 0 && <p className={s.body}>There would be {naira(v.booking.passLeft)} left for a new guest to pay on your seat.</p>}
    <Ask label="Their name"><input className={s.input} value={name} onChange={e => setName(e.target.value)} /></Ask>
    <Ask label="Their WhatsApp number"><input className={s.input} type="tel" value={phone} onChange={e => setPhone(e.target.value)} /></Ask>
    <button className={v.booking.canMove ? s.second : s.main} disabled={!name.trim() || !phone.trim()} onClick={() => act('pass_on', { name, phone })}>Give {name.trim().split(/\s+/)[0] || 'them'} my seat</button>
    <button className={s.plain} onClick={back}>Keep my seat</button>
  </>
}

export default function MeApp({ token = window.location.pathname.split('/')[2] || '', today = lagosToday() }) {
  const [v, setV] = useState(null), [view, setView] = useState('home'), [err, setErr] = useState(''), [busy, setBusy] = useState(false), [note, setNote] = useState('')
  const started = useRef('')
  const show = (name, message = '') => { setErr(''); setNote(message); setView(name); window.scrollTo(0, 0) }

  useEffect(() => {
    if (started.current === token + today) return
    started.current = token + today
    // Back from paying: Paystack adds the reference to this page's address
    const reference = new URLSearchParams(window.location.search).get('reference')
    if (reference && !PRACTICE) window.history.replaceState(null, '', window.location.pathname)
    setV(null); show('home')
    mine(token, reference ? 'check' : 'load', { reference }).then(r => {
      setV(r)
      if (r.payment === 'paid') setNote('Thank you, your payment is in.')
      if (r.payment === 'pending') setNote("Your payment hasn't come through. If your bank says it has gone, give it a few minutes and open this page again.")
      if (r.payment === 'mismatch') setNote("Something about that payment doesn't match. Please send us a message so we can look into it.")
    }).catch(e => setErr(e.message))
  }, [token, today])

  async function act(action, body, then = 'home', message = '') {
    setBusy(true); setErr('')
    try { const r = await mine(token, action, body); setV(r); if (then !== 'stay') show(action === 'give' ? 'gave' : action === 'pass_on' ? 'passed' : then, message) }
    catch (e) { setErr(e.message); window.scrollTo(0, 0) }
    setBusy(false)
  }
  async function pay(amount, email) {
    setBusy(true); setErr('')
    try {
      if (REHEARSAL) {
        await invoke('practice', { action: 'pay', token, edition_id: v.edition.id, amount_kobo: amount, email })
        setV(await mine(token, 'load')); show('home', 'Thank you, your payment is in.'); setBusy(false); return
      }
      const r = await mine(token, 'pay', { amount_kobo: amount, email })
      if (!PRACTICE) { window.location.assign(r.url); return }
      const done = await mine(token, 'check', { reference: r.reference })
      setV(done); show('home', 'Thank you, your payment is in.')
    } catch (e) { setErr(e.message); window.scrollTo(0, 0) }
    setBusy(false)
  }
  const back = () => show('home')

  const links = v && [v.met?.length > 0 && ["People you've met", 'met', v.met.length], v.promise && ['Your commitment', 'promise'], v.sharing && ['How people find you afterwards', 'sharing'], v.member && ['Suggest a theme', 'suggest']].filter(Boolean)
  const More = () => links.length > 0 && <div className={s.dates}>{links.map(([t, to, n]) => <button key={to} onClick={() => show(to)}>{t}<span aria-hidden="true">{n || '→'}</span></button>)}</div>
  const live = v?.tonight?.here && v.tonight.stage !== 'done'
  // Tables and the closing question appear without anyone having to reload
  useEffect(() => {
    if (!live) return
    const t = setInterval(() => { if (!document.hidden) mine(token, 'load').then(setV).catch(() => {}) }, 5000)
    return () => clearInterval(t)
  }, [live, token])

  const body = () => {
    if (!v) return !err && <p className={s.body}>One moment</p>
    if (view === 'gave') return <Gave g={v.gave} back={back} />
    if (view === 'passed') return <Gave g={v.gave} passed back={back} />
    if (view === 'met' && v.met.length) return <Met v={v} act={act} back={back} />
    if (view === 'promise' && v.promise) return <Commitment v={v} act={act} token={token} back={back} />
    if (view === 'sharing') return <Sharing v={v} act={act} back={back} />
    if (view === 'suggest') return <Suggest v={v} act={act} back={back} />
    if (v.tonight && view !== 'pay') return <Tonight v={v} act={act} pay={() => show('pay')} busy={busy} token={token} />
    if (v.stopped) return <><h1 className={s.h1}>Understood, {v.first}.</h1><p className={s.body}>We won't send you any more invitations. If you change your mind, this page is still yours.</p><button className={s.plain} onClick={() => act('come_back')}>I've changed my mind</button></>
    if (!v.edition) return <><Coffee v={v} act={act} /><h1 className={s.h1}>We'll be in touch, {v.first}.</h1>
      <p className={s.body}>{v.dates.length ? "You'll hear from us before seats open. These are the dates we have so far." : "You'll hear from us when the next date is set."}</p>
      <Facts rows={v.dates.map(e => [longDate(e.date), e.theme || 'Theme to come'])} />
      <More />
      {v.next.length > 0 && <button className={s.plain} onClick={() => act('come_back')}>Show me my invitation again</button>}
      <button className={s.quiet} onClick={() => act('not_now', { answer: 'stop' })}>Please don't send me invitations</button></>

    const e = v.edition, b = v.booking
    if (view === 'give' && v.give?.left) return <Give v={v} act={act} back={back} />
    if (!b) {
      if (view === 'reserve' && !v.opens && !v.full) return <>
        <h1 className={s.h2}>Reserve your seat, {v.first}.</h1>
        <p className={s.body}>{longDate(e.date)}, {naira(e.price)} with dinner included.</p>
        <Rules v={v} today={today} /><Amount v={v} pay={pay} busy={busy} /><button className={s.plain} onClick={back}>Back</button></>
      const soon = v.coffee && v.coffee.answer !== 'no' && v.coffee.date < e.date
      return <>
        <Coffee v={v} act={act} />
        {!soon && !v.opens && <Chair />}
        <h1 className={soon || v.opens ? s.h2 : s.h1}>{v.opens ? `${v.first}, our next evening is on ${longDate(e.date)}.` : v.member ? `${v.first}, we've kept your seat.` : `${v.first}, I kept a seat for you.`}</h1>
        {v.from?.line && <><p className={s.quote}>“{v.from.line}”</p><p className={s.by}>{v.from.name}</p></>}
        {e.theme && <div className={s.theme}><h2>{e.theme}</h2>{e.about && <p>{e.about}</p>}</div>}
        <p className={s.body}>{v.member ? "You know how it goes by now. There'll be new people to meet, and some you promised to call and haven't." : 'Good food, games and proper conversation, in a small room full of people worth meeting. Hosted by Sam.'}</p>
        <Facts rows={[['When', `${longDate(e.date)}, ${e.doors}`], ['Where', e.venue || 'We’ll tell you soon'], ['Price', `${naira(e.price)}, dinner included`]]} />
        {e.mains.length > 0 && <details className={s.fold}><summary>See what's for dinner</summary><p className={s.body}>{e.serving === 'choose' ? 'Choose one when you reserve. You can change your mind later.' : 'A buffet, so take what you like and go back for more.'}</p><Menu mains={e.mains} /></details>}
        {v.full ? <p className={s.body}>Every seat for this one is taken. Pick another date and you'll hear from us first.</p>
          : v.opens ? <p className={s.body}>{v.opens === 'soon' ? "Seats aren't open yet; we'll tell you as soon as they are." : `Seats open on ${longDate(v.opens)}. Come back to this page then; it's yours.`}</p>
          : <><button className={s.main} onClick={() => show('reserve')}>Reserve my seat</button>
            <p className={s.small}>{v.least >= e.price ? `${naira(e.price)} now, since we're so close to the day` : `${naira(v.least)} now, the rest on or before ${longDate(v.deadlines.full)}`}</p></>}
        {v.give && v.give.left > 0 && !v.full && <section className={s.block}><h2 className={s.h3}>Bring someone along</h2><p className={s.body}>You can invite {v.give.left === 1 ? 'one person' : `${v.give.left} people`}. Tell us who it is and why you thought of them, then send them the link.</p><button className={s.second} onClick={() => show('give')}>Invite someone</button></section>}
        {v.give?.given.length > 0 && <Facts rows={v.give.given.map(g => [g.name, g.coming ? 'Has reserved' : "Hasn't reserved yet"])} />}
        <section className={s.block}><h2 className={s.h3}>{v.full ? 'Come to another one.' : `${dayMonth(e.date)} already spoken for?`}</h2>
          <p className={s.body}>{v.dates.length ? "We'll forgive you this once. Pick another date and we'll write to you before those seats open." : "We'll forgive you this once, and write to you when the next date is set."}</p>
          <div className={s.dates}>{v.dates.map(x => <button key={x.id} onClick={() => act('not_now', { answer: x.id }, 'home', `Thank you, ${longDate(x.date)} it is.`)}>{longDate(x.date)}<span>{x.theme || 'Pick this one'}</span></button>)}<button onClick={() => act('not_now', { answer: 'unsure' })}>I'll wait and see<span aria-hidden="true">→</span></button></div></section>
        <More />
      </>
    }

    if (view === 'pay' && b.left > 0) return <><h1 className={s.h2}>{naira(b.left)} left to pay</h1><Amount v={v} pay={pay} busy={busy} /><button className={s.plain} onClick={back}>Back</button></>
    if (view === 'questions') return <Questions v={v} act={act} back={back} />
    if (view === 'dinner') return <Dinner v={v} act={act} back={back} />
    if (view === 'prepare') return <Prepare v={v} act={act} back={back} />
    if (view === 'change') return <Change v={v} act={act} back={back} />
    const next = !b.answered ? ['Tell us about yourself', 'questions'] : e.serving === 'choose' && e.mains.length > 0 && !b.main && b.canChoose && !b.late ? ['Choose your dinner', 'dinner'] : b.left > 0 ? [`Pay ${b.late ? `the ${naira(b.owes)} due` : 'some more'}`, 'pay'] : !b.prepared ? ['Two things before the evening', 'prepare'] : null
    const also = [b.left > 0 && ['Pay some more', 'pay'], e.mains.length > 0 && (e.serving === 'choose' ? ['Your dinner', 'dinner', b.main] : ["What's for dinner", 'dinner']), ['Two things before the evening', 'prepare', b.prepared], v.give?.left > 0 && [`Invite someone, ${v.give.left} left`, 'give']].filter(x => x && x[1] !== next?.[1])
    return <>
      <Coffee v={v} act={act} />
      <h1 className={s.h1}>See you on {longDate(e.date)}, {v.first}.</h1>
      <Facts rows={[['Doors', e.doors], ['Dinner', e.dinner], ['Where', e.venue || 'We’ll tell you soon'], ['Theme', e.theme], ['Paid', b.left ? `${naira(b.paid)} of ${naira(e.price)}` : `${naira(b.paid)}, all of it`],
        [b.late ? 'Was due' : 'Next', b.left > 0 && `${naira(b.owes)}, ${b.late ? '' : 'by '}${longDate(b.due)}`], ['Then', b.left > b.owes && `${naira(b.left - b.owes)}, by ${longDate(v.deadlines.full)}`]]} />
      {next && <button className={s.main} onClick={() => show(next[1])}>{next[0]}</button>}
      <div className={s.dates}>{also.map(([t, to, done]) => <button key={to} onClick={() => show(to)}>{t}<span aria-hidden={done ? undefined : true}>{typeof done === 'string' && done ? done : done ? 'Done' : '→'}</span></button>)}</div>
      {v.give?.given.length > 0 && <Facts rows={v.give.given.map(g => [g.name, g.coming ? 'Has reserved' : "Hasn't reserved yet"])} />}
      <More />
      {b.canGive && <button className={s.quiet} onClick={() => show('change')}>Something's come up</button>}
    </>
  }
  return <main className={s.page}><div className={s.col}>
    <p className={s.brand}>NICE2<span>MEETYA!</span></p>
    {err && <p className={s.err} role="alert">{err}</p>}
    {note && <p className={s.ok} role="status">{note}</p>}
    {body()}
  </div></main>
}
