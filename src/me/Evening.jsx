// The guest's phone on the night, and the people they have met
import { useEffect, useState } from 'react'
import { waLink } from '../reg/api.js'
import { PRACTICE } from '../lib/backend.js'
import { longDate, naira } from '../../supabase/functions/_shared/terms.ts'
import { lock, unlock, keepKey, findKey } from '../lib/lock.js'
import { pageLink } from '../people/lib.js'
import { TOPICS } from '../../supabase/functions/_shared/starters.ts'
import s from './Me.module.css'

const list = names => (names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`)

// Whatever the room is being asked, answered from here. You can change your answer until it closes.
function Question({ a, act, busy }) {
  const [text, setText] = useState(''), [again, setAgain] = useState(false), send = value => { act('answer', { key: a.key, value }, 'stay'); setAgain(false); setText('') }
  const done = a.mine != null && !again, typed = <><button className={s.main} style={{ marginTop: 14 }} disabled={busy || !text.trim()} onClick={() => send(text)}>Send</button></>
  return <section className={s.asked}>
    {a.head && <h1 className={s.h2}>{a.head}</h1>}
    {a.shown && <p className={s.shown}>{a.shown}</p>}
    {a.kind === 'story' ? <p className={s.body}>{done ? 'Your story is in. Nobody can see whose it is until you own up.' : a.q}</p> : <p className={a.head ? s.body : s.question}>{a.q}</p>}
    {a.kind === 'choice' && <div className={s.choices}>{a.options.map((o, i) => <button key={o} aria-pressed={a.mine === String(i)} disabled={busy} onClick={() => send(String(i))}>{o}</button>)}</div>}
    {['word', 'guess', 'story'].includes(a.kind) && (done ? <><p className={s.mine}>{a.kind === 'story' ? `“${a.mine}”` : a.mine}</p><button className={s.quiet} onClick={() => { setAgain(true); setText(a.mine) }}>Change it</button></>
      : a.kind === 'story' ? <><textarea className={s.input} aria-label="Your story" rows={4} maxLength={240} value={text} onChange={e => setText(e.target.value)} />{typed}</>
      : <><input className={s.input} aria-label={a.q} maxLength={24} inputMode={a.kind === 'guess' ? 'decimal' : 'text'} value={text} onChange={e => setText(e.target.value)} />{typed}</>)}
    {a.mine != null && a.kind === 'choice' && <p className={s.body}>Now look up at the screen.</p>}
  </section>
}

// Written once, locked on this phone, opened only with their own key
export function Commitment({ v, act, token, writing, back }) {
  const [words, setWords] = useState(''), [open, setOpen] = useState(''), [err, setErr] = useState(''), p = v.promise, key = findKey(token), fresh = p && (!writing || p.lead === writing.lead)
  useEffect(() => { if (p && key) unlock(key, p.cipher, p.iv).then(setOpen).catch(() => setOpen('')) }, [p?.id, key])
  async function write() {
    try { const l = await lock(words.trim()); keepKey(token, l.key); await act('promise', { cipher: l.cipher, iv: l.iv }, 'stay') } catch { setErr("This phone couldn't lock it. Try another browser.") }
  }
  if (writing && !v.tonight.written) return <><h1 className={s.h2}>{writing.lead || 'I will…'}</h1>
    <textarea className={s.input} aria-label="Finish the sentence" rows={5} maxLength={1500} value={words} onChange={e => setWords(e.target.value)} />
    <p className={s.body} style={{ marginTop: 14 }}>Only you can read this. It's locked on this phone before it's saved, so not Sam, not anyone else, can open it.</p>{err && <p className={s.err}>{err}</p>}
    <button className={s.main} disabled={words.trim().length < 3} onClick={write}>Lock it in</button></>
  if (!fresh) return null
  return <><h1 className={s.h2}>{p.lead || 'Your commitment'}</h1>
    {open ? <p className={s.question}>{open}</p> : <p className={s.body}>This phone doesn't have your key. Open the private link you sent yourself on WhatsApp.</p>}
    {open && writing && <><p className={s.body}>Send yourself the key now. It's the only way to open this on another phone, and nobody else has it.</p><a className={s.main} href={PRACTICE ? undefined : waLink(`My Nice2Meetya! commitment. Private link, keep it: ${pageLink(token)}#k=${key}`)} target="_blank" rel="noreferrer">Send it to myself on WhatsApp</a></>}
    {!writing && <><label className={s.f}><span>How is it going? Only you see this</span><select className={s.input} value={p.progress || ''} onChange={e => act('progress', { id: p.id, progress: e.target.value }, 'stay')}><option value="" disabled>Choose one</option>{['Not started', 'Slow going', 'Moving', 'On track', 'Nearly there'].map((t, i) => <option key={t} value={i + 1}>{t}</option>)}</select></label><button className={s.plain} onClick={back}>Back to my page</button></>}</>
}

export function Tonight({ v, act, pay, busy, token }) {
  const t = v.tonight, [picked, setPicked] = useState([]), left = v.booking?.left || 0
  const owing = left > 0 && <button className={s.second} onClick={pay}>Pay the {naira(left)} left</button>
  const notice = <>{t.notice && <p className={s.notice} role="status">{t.notice}</p>}{t.ask && <Question key={t.ask.key} a={t.ask} act={act} busy={busy} />}</>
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
    {notice}
    <h1 className={s.h2}>Who would you have liked more time with?</h1>
    <p className={s.body}>Choose up to three. We won't tell anyone who you chose; it helps us put you together again.</p>
    <div className={s.room}>{t.room.map(p => { const on = picked.includes(p.id); return <button key={p.id} aria-pressed={on} disabled={!on && picked.length >= 3} onClick={() => setPicked(on ? picked.filter(x => x !== p.id) : [...picked, p.id])}>{p.name}</button> })}</div>
    <button className={s.main} disabled={busy || !picked.length} onClick={() => act('more_time', { people: picked })}>Done</button>
    <button className={s.quiet} onClick={() => act('more_time', { people: [] })}>I spoke to everyone I wanted to</button></>
  if (t.table) return <>
    {notice}
    <p className={s.tableNo}>Table <span>{t.table.no}</span></p>
    {t.table.topic && <h1 className={s.h2}>{t.table.topic}</h1>}
    {t.introduce?.length > 0 && <p className={s.body}>You're introducing {list(t.introduce)}. Tell the table what you admire about them.</p>}
    {t.question && <p className={s.question}>{t.question}</p>}
    <p className={s.body}>{t.table.people.length ? `You're with ${list(t.table.people)}.` : "You're the first one here."}</p>
    {spy}
    <p className={s.body}>You can put your phone away now.</p></>
  if (['pairs', 'word', 'moments'].includes(t.stage)) return <>{notice}{spy}</>
  if (t.stage === 'stories') return <>{notice}<h1 className={s.h2}>Whose story is this?</h1>{t.reading && <p className={s.question}>“{t.reading}”</p>}<p className={s.body}>Guess first; the owner owns up after.</p></>
  if (t.stage === 'fishbowl') return <>{notice}<h1 className={s.h1}>Fishbowl</h1><p className={s.body}>Two teams, one phone passed round. Round one, describe it. Round two, one word only. Round three, act it out.</p></>
  if (t.stage === 'toast') return <>{notice}<h1 className={s.h1}>Raise a glass</h1><p className={s.body}>{t.say}</p></>
  if (t.stage === 'promise') return <>{notice}<Commitment v={v} act={act} token={token} writing={t.promise} /></>
  if (t.stage === 'dinner') return <>{notice}<h1 className={s.h1}>Dinner is served.</h1><p className={s.body}>Come and eat. You can put your phone away now.</p>{spy}</>
  return <>
    {t.ask?.key !== 'story' && notice}
    <h1 className={s.h1}>You're in, {v.first}.</h1>
    <p className={s.body}>Get a drink, sit anywhere and join a game.{t.tables && " We'll call you to your table soon."}</p>
    {t.topics.length > 0 && <label className={s.f}><span>Later you'll change tables. What would you like to talk about?</span>
      <select className={s.input} value={t.later} onChange={e => act('later_topic', { topic: e.target.value }, 'stay')}><option value="" disabled>Choose a topic</option>{t.topics.map(x => <option key={x}>{x}</option>)}</select></label>}
    {t.ask?.key === 'story' && notice}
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

export const SHARE = [['all', 'My name, work and WhatsApp'], ['work', 'My name and work'], ['none', 'Nothing']]
export function Sharing({ v, act, back }) {
  return <>
    <h1 className={s.h2}>How people find you afterwards</h1>
    <p className={s.body}>When an evening ends, everyone you shared a table with gets a list called “People you've met” on their own page. Nobody else can see it.</p>
    <p className={s.label}>On their page, you look like this</p>
    <div className={s.quoteBox}>{v.sharing === 'none' || !v.sharing ? <p className={s.body} style={{ margin: 0 }}>You're not on it.</p> : <div className={s.card}><b>{v.card.name}</b>{v.card.work && <span>{v.card.work}</span>}{v.sharing === 'all' && <em>Say hello on WhatsApp</em>}</div>}</div>
    <label className={s.f}><span>Let them have</span><select className={s.input} value={v.sharing} onChange={e => act('sharing', { share: e.target.value }, 'stay')}>{SHARE.map(([k, t]) => <option key={k} value={k}>{t}</option>)}</select></label>
    <button className={s.plain} onClick={back}>Back to my page</button></>
}

export function Suggest({ v, act, back }) {
  const [words, setWords] = useState(''), own = v.picked.filter(t => !TOPICS.includes(t))
  return <>
    <h1 className={s.h2}>What should we get into next?</h1>
    <p className={s.body}>Pick all that interest you. The favourites go to a vote, and the winner becomes the theme for an evening.</p>
    <div className={s.tiles}>{TOPICS.map(t => { const on = v.picked.includes(t); return <button key={t} aria-pressed={on} onClick={() => act('suggest', { words: t, off: on }, 'stay')}>{t}</button> })}</div>
    <label className={s.f}><span>What did we miss? A whole theme or one small question, we'll take either.</span><textarea className={s.input} rows={3} maxLength={300} value={words} onChange={e => setWords(e.target.value)} /></label>
    {own.length > 0 && <p className={s.body}>You've sent: {own.join('; ')}</p>}
    <button className={words.trim() ? s.main : s.second} disabled={!words.trim()} onClick={() => act('suggest', { words }, 'home', 'Thank you, Sam has it.')}>Add mine</button>
    <button className={s.plain} onClick={back}>Back to my page</button></>
}
