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
  if (!t.here) return <>
    <h1 className={s.h1}>Tonight's the night, {v.first}.</h1>
    <p className={s.body}>{t.venue ? `We're at ${t.venue}. ` : ''}Tap this when you get to the door, and pick up your name card on your way in.</p>
    <button className={s.main} disabled={busy} onClick={() => act('here')}>I'm here</button>{owing}</>
  if (t.stage === 'closing') return t.answered ? <>
    <h1 className={s.h1}>Thank you for coming, {v.first}.</h1>
    <p className={s.body}>Stay as long as you like. The people you sat with will be on this page after tonight.</p>
    {v.next[0] && <p className={s.body}>The next one is on {longDate(v.next[0].date)}{v.next[0].theme && `: ${v.next[0].theme}`}. Do keep the day.</p>}</> : <>
    <h1 className={s.h2}>Who would you have liked more time with?</h1>
    <p className={s.body}>Choose up to three. We won't tell anyone who you chose; it helps us put you together again.</p>
    <div className={s.room}>{t.room.map(p => { const on = picked.includes(p.id); return <button key={p.id} aria-pressed={on} disabled={!on && picked.length >= 3} onClick={() => setPicked(on ? picked.filter(x => x !== p.id) : [...picked, p.id])}>{p.name}</button> })}</div>
    <button className={s.main} disabled={busy || !picked.length} onClick={() => act('more_time', { people: picked })}>Done</button>
    <button className={s.quiet} onClick={() => act('more_time', { people: [] })}>I spoke to everyone I wanted to</button></>
  if (t.table) return <>
    <p className={s.tableNo}>Table <span>{t.table.no}</span></p>
    {t.table.topic && <h1 className={s.h2}>{t.table.topic}</h1>}
    <p className={s.body}>{t.table.people.length ? `You're with ${list(t.table.people)}.` : "You're the first one here."}</p>
    <p className={s.body}>You can put your phone away now.</p></>
  if (t.stage === 'dinner') return <><h1 className={s.h1}>Dinner is served.</h1><p className={s.body}>Everyone is at the long table. You can put your phone away now.</p></>
  return <>
    <h1 className={s.h1}>You're in, {v.first}.</h1>
    <p className={s.body}>Get a drink, sit anywhere and join a game. We'll call you to your table soon.</p>
    {t.topics.length > 0 && <label className={s.f}><span>Later you'll change tables. What would you like to talk about?</span>
      <select className={s.input} value={t.later} onChange={e => act('later_topic', { topic: e.target.value }, 'stay')}><option value="" disabled>Choose a topic</option>{t.topics.map(x => <option key={x}>{x}</option>)}</select></label>}
    {owing}</>
}

const WHAT = [['', 'Nothing yet'], ['touch', "We've kept in touch"], ['business', "We've done business"], ['advice', 'They gave me good advice'], ['referral', 'They referred or introduced me']]
export function Met({ v, act, back }) {
  return <>
    <h1 className={s.h2}>People you've met</h1>
    {v.met.map(p => <section key={p.id} className={s.person}>
      <div className={s.who}><h2>{p.name}</h2>{p.work && <p>{p.work}</p>}<p>{p.evening}</p></div>
      {p.phone && <a className={s.hello} href={PRACTICE ? undefined : waLink(`Hi ${p.name.split(' ')[0]}, it's ${v.first} from Nice2Meetya!`, p.phone)} target="_blank" rel="noreferrer" aria-label={`Say hello to ${p.name} on WhatsApp`}>Say hello</a>}
      <label className={s.f}><span>What has come of it?</span><select className={s.input} value={p.what} onChange={e => act('came_of_it', { other_id: p.id, what: e.target.value }, 'stay')}>{WHAT.map(([k, t]) => <option key={k} value={k}>{t}</option>)}</select></label>
    </section>)}
    <p className={s.body}>Only you can see what you choose. Sam sees totals, never names.</p>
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
