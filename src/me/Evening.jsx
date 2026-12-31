// The guest's phone on the night, and the people they have met
import { useState } from 'react'
import { waLink } from '../reg/api.js'
import { PRACTICE } from '../lib/backend.js'
import { longDate, naira } from '../../supabase/functions/_shared/terms.ts'
import s from './Me.module.css'

const list = names => (names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`)

export function Tonight({ v, act, pay, busy }) {
  const t = v.tonight, [picked, setPicked] = useState([]), left = v.booking?.left || 0
  const owing = left > 0 && <button className={s.second} onClick={pay}>Pay the {naira(left)} left</button>
  const Notice = () => <>{t.notice && <p className={s.notice} role="status">{t.notice}</p>}{t.menti && <a className={s.main} style={{ marginBottom: 20 }} href={PRACTICE ? undefined : t.menti} target="_blank" rel="noreferrer">Vote on Mentimeter</a>}</>
  const spy = t.spy && <details className={s.spy}><summary>You have a secret mission</summary><h2 className={s.h3}>{t.spy.title}</h2><p className={s.body}>{t.spy.brief}</p><p className={s.body}>After dinner, share what you found with the room, but never who.</p><button className={s.quiet} onClick={() => act('pass_mission', {}, 'stay')}>Give it to someone else</button></details>
  if (!t.here) return <>
    <h1 className={s.h1}>Tonight's the night, {v.first}.</h1>
    <p className={s.body}>{t.venue ? `We're at ${t.venue}. ` : ''}Tap this when you get to the door, and pick up your name card on your way in.</p>
    <button className={s.main} disabled={busy} onClick={() => act('here')}>I'm here</button>{owing}</>
  if (t.stage === 'closing') return t.answered ? <>
    <h1 className={s.h1}>Thank you for coming, {v.first}.</h1>
    <p className={s.body}>Stay as long as you like. The people you sat with will be on this page after tonight.</p>
    {v.next[0] && <p className={s.body}>The next one is on {longDate(v.next[0].date)}{v.next[0].theme && `: ${v.next[0].theme}`}. Do keep the day.</p>}
    {t.afterroom && <a className={s.main} href={PRACTICE ? undefined : t.afterroom} target="_blank" rel="noreferrer">Join the after-room on WhatsApp</a>}</> : <>
    <Notice />
    <h1 className={s.h2}>Who would you have liked more time with?</h1>
    <p className={s.body}>Choose up to three. We won't tell anyone who you chose; it helps us put you together again.</p>
    <div className={s.room}>{t.room.map(p => { const on = picked.includes(p.id); return <button key={p.id} aria-pressed={on} disabled={!on && picked.length >= 3} onClick={() => setPicked(on ? picked.filter(x => x !== p.id) : [...picked, p.id])}>{p.name}</button> })}</div>
    <button className={s.main} disabled={busy || !picked.length} onClick={() => act('more_time', { people: picked })}>Done</button>
    <button className={s.quiet} onClick={() => act('more_time', { people: [] })}>I spoke to everyone I wanted to</button></>
  if (t.table) return <>
    <Notice />
    <p className={s.tableNo}>Table <span>{t.table.no}</span></p>
    {t.table.topic && <h1 className={s.h2}>{t.table.topic}</h1>}
    {t.question && <p className={s.question}>{t.question}</p>}
    <p className={s.body}>{t.table.people.length ? `You're with ${list(t.table.people)}.` : "You're the first one here."}</p>
    {spy}
    <p className={s.body}>You can put your phone away now.</p></>
  if (t.stage === 'pairs') return <><Notice /><h1 className={s.h1}>This or That</h1><p className={s.body}>Watch the screen and walk to the side you pick. You won't need your phone for this one.</p>{spy}</>
  if (t.stage === 'dinner') return <><Notice /><h1 className={s.h1}>Dinner is served.</h1><p className={s.body}>Everyone is at the long table. You can put your phone away now.</p>{spy}</>
  return <>
    <Notice />
    <h1 className={s.h1}>You're in, {v.first}.</h1>
    <p className={s.body}>Get a drink, sit anywhere and join a game. We'll call you to your table soon.</p>
    {t.topics.length > 0 && <label className={s.f}><span>Later you'll change tables. What would you like to talk about?</span>
      <select className={s.input} value={t.later} onChange={e => act('later_topic', { topic: e.target.value }, 'stay')}><option value="" disabled>Choose a topic</option>{t.topics.map(x => <option key={x}>{x}</option>)}</select></label>}
    {spy}
    {owing}</>
}

const WHAT = [['', 'Nothing yet'], ['touch', "We've kept in touch"], ['business', "We've done business"], ['advice', 'They gave me good advice'], ['referral', 'They referred or introduced me']]
export function Met({ v, act, back }) {
  const [open, setOpen] = useState(''), evenings = [...new Map(v.met.map(p => [p.date, p.evening]))]
  return <>
    <h1 className={s.h2}>People you've met</h1>
    {evenings.map(([date, name]) => <section key={date} className={s.evening}><h2>{name}</h2>
      {v.met.filter(p => p.date === date).map(p => <div key={p.id}>
        <button className={s.met} aria-expanded={open === p.id} onClick={() => setOpen(open === p.id ? '' : p.id)}><span><b>{p.name}</b>{p.work}</span>{p.what && <em>{WHAT.find(w => w[0] === p.what)[1]}</em>}</button>
        {open === p.id && <div className={s.metOpen}>
          {p.phone && <a className={s.main} href={PRACTICE ? undefined : waLink(`Hi ${p.name.split(' ')[0]}, it's ${v.first} from Nice2Meetya!`, p.phone)} target="_blank" rel="noreferrer">Say hello on WhatsApp</a>}
          <label className={s.f}><span>What has come of it?</span><select className={s.input} value={p.what} onChange={e => act('came_of_it', { other_id: p.id, what: e.target.value }, 'stay')}>{WHAT.map(([k, t]) => <option key={k} value={k}>{t}</option>)}</select></label>
          <p className={s.body}>Only you can see this. Sam sees totals, never names.</p></div>}
      </div>)}</section>)}
    <button className={s.plain} onClick={back}>Back to my page</button>
  </>
}

export function Coffee({ v, act }) {
  const c = v.coffee
  if (!c || c.answer === 'no') return null
  return <section className={s.quoteBox}>
    <h2 className={s.h3}>Coffee{c.people.length > 0 && ` with ${list(c.people)}`}</h2>
    <p className={s.body}>{longDate(c.date)}{c.time && `, ${c.time}`}, {c.place}. Everyone sorts out their own bill.</p>
    {c.answer === 'yes' ? <p className={s.ok} style={{ margin: 0 }}>You're going.</p> : <button className={s.main} onClick={() => act('coffee', { id: c.id, answer: 'yes' }, 'stay')}>I'll be there</button>}
    <button className={s.quiet} onClick={() => act('coffee', { id: c.id, answer: 'no' }, 'stay')}>I can't make it</button>
  </section>
}

export function Suggest({ act, back }) {
  const [words, setWords] = useState('')
  return <>
    <h1 className={s.h2}>What should we talk about at a coming evening?</h1>
    <textarea className={s.input} aria-label="Your topic" rows={3} maxLength={300} value={words} onChange={e => setWords(e.target.value)} />
    <button className={s.main} disabled={!words.trim()} onClick={() => act('suggest', { words }, 'home', 'Thank you, Sam has it.')}>Send it</button>
    <button className={s.plain} onClick={back}>Back</button></>
}
