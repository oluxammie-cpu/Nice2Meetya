// The host's year: the calendar, the after-room and topics
import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase.js'
import { PRACTICE } from '../lib/backend.js'
import { Login } from '../reg/HostReg.jsx'
import { Field, Sure, HostNav, goTo, some } from '../host/ui.jsx'
import { people as peopleCall } from '../people/api.js'
import { editions as call } from '../editions/api.js'
import { calendar } from '../../supabase/functions/_shared/calendar.ts'
import { addDays, longDate, dayMonth, lagosToday } from '../../supabase/functions/_shared/terms.ts'
import { TOPICS } from '../../supabase/functions/_shared/starters.ts'
import { THEMES } from '../library/themes.js'
import h from '../reg/Host.module.css'
import s from '../people/People.module.css'

function Shell({ at, nav, children }) {
  const [authed, setAuthed] = useState(PRACTICE), [checking, setChecking] = useState(!PRACTICE)
  const [data, setData] = useState(null), [people, setPeople] = useState(null), [err, setErr] = useState('')
  useEffect(() => {
    if (PRACTICE) return
    supabase.auth.getSession().then(({ data }) => { setAuthed(!!data.session); setChecking(false) })
    const { data: sub } = supabase.auth.onAuthStateChange((_e, session) => setAuthed(!!session))
    return () => sub.subscription.unsubscribe()
  }, [])
  async function run(action, body) {
    setErr('')
    try { const r = await call(action, body); setData(r); return r }
    catch (e) { setErr(e.message); window.scrollTo(0, 0); return null }
  }
  useEffect(() => { if (authed) { run('overview'); peopleCall('overview').then(r => setPeople(r.people)).catch(e => setErr(e.message)) } }, [authed])
  if (checking) return null
  if (!authed) return <div className={h.page}><Login redirect={`/host/${at}`} /></div>
  return <div className={h.page}><div className={h.col}>
    <HostNav at={at} nav={nav} />
    {err && <p className={s.err} role="alert">{err}</p>}
    {!data || !people ? !err && <p className={s.empty}>One moment</p> : children({ data, people, run })}
  </div></div>
}

/* ─────────── Calendar ─────────── */
const monthName = m => new Date(m + '-01T00:00:00Z').toLocaleDateString('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' })
const shift = (m, n) => { const d = new Date(m + '-01T00:00:00Z'); d.setUTCMonth(d.getUTCMonth() + n); return d.toISOString().slice(0, 7) }
const WHERE = { topics: 'Go to Topics', afterroom: 'Go to the after-room', editions: 'Open this edition' }

function Item({ x, run, nav, today }) {
  const [open, setOpen] = useState(false), [date, setDate] = useState(x.date), [title, setTitle] = useState(x.title)
  const mine = x.kind === 'own', task = (x.kind === 'task' && !x.own) || mine
  const save = patch => run('plan_save', { ...(mine ? { id: x.id, title } : { key: x.key }), date: x.date, done: !!x.done, ...patch })
  return <li>
    <div className={s.task}>
      {task && <input type="checkbox" className={s.tick} checked={!!x.done} aria-label={`Done: ${x.title}`} onChange={e => save({ date: x.date, title: x.title, done: e.target.checked })} />}
      <button className={s.row} aria-expanded={open} onClick={() => setOpen(!open)}><span className={s.who}><span className={x.kind === 'evening' ? s.name : ''} style={{ fontSize: 17 }}><span className={x.done ? s.done : ''}>{x.title}</span></span><span className={x.date < today && (task || x.own) && !x.done && !(x.until && x.until <= today) ? s.late : s.meta} style={{ textAlign: 'left' }}>{longDate(x.date)}</span></span></button>
    </div>
    {open && <div className={s.open}>
      {mine && <Field label="What"><input className={s.input} value={title} onChange={e => setTitle(e.target.value)} /></Field>}
      {task && <><Field label="Day"><input className={s.input} type="date" value={date} onChange={e => setDate(e.target.value)} /></Field>
        {(date !== x.date || title !== x.title) && <button className={s.main} disabled={!date} onClick={() => save({ date, title })}>Save</button>}</>}
      {x.go && <button className={task ? s.second : s.main} style={{ marginBottom: 10 }} onClick={() => goTo(nav, ...x.go)}>{WHERE[x.go[0]]}</button>}
      {mine && <Sure className={s.danger} ask={`Remove "${x.title}"?`} yes="Remove it" onYes={() => run('plan_drop', { id: x.id })}>Remove</Sure>}
    </div>}
  </li>
}

function Calendar({ data, run, nav, today }) {
  const [month, setMonth] = useState(today.slice(0, 7)), [day, setDay] = useState(''), [adding, setAdding] = useState(false), [title, setTitle] = useState(''), [date, setDate] = useState('')
  const all = calendar(data), on = d => all.filter(x => x.date === d)
  const turn = n => { setMonth(shift(month, n)); setDay('') }
  const start = month + '-01', pad = (new Date(start + 'T00:00:00Z').getUTCDay() + 6) % 7, count = new Date(Date.UTC(+month.slice(0, 4), +month.slice(5), 0)).getUTCDate()
  const late = all.filter(x => (x.kind === 'task' || x.kind === 'own') && !x.done && x.date < today && x.date >= addDays(today, x.own ? -13 : -45) && !(x.until && x.until <= today))
  const shown = day ? on(day) : all.filter(x => x.date.startsWith(month) && (month !== today.slice(0, 7) || x.date >= today))
  const items = list => <ul className={s.list}>{list.map(x => <Item key={x.key + x.date + x.title} x={x} run={run} nav={nav} today={today} />)}</ul>
  if (adding) return <>
    <h2 className={s.h}>Add to your calendar</h2>
    <Field label="What"><input className={s.input} value={title} autoFocus onChange={e => setTitle(e.target.value)} /></Field>
    <Field label="Day"><input className={s.input} type="date" value={date} onChange={e => setDate(e.target.value)} /></Field>
    <button className={s.main} disabled={!title.trim() || !date} onClick={async () => { if (await run('plan_save', { title, date })) { setAdding(false); setTitle(''); setMonth(date.slice(0, 7)); setDay(date) } }}>Add</button>
    <button className={s.plain} onClick={() => setAdding(false)}>Cancel</button></>
  return <>
    <div className={s.month}><button aria-label="Month before" onClick={() => turn(-1)}>‹</button><h2>{monthName(month)}</h2><button aria-label="Month after" onClick={() => turn(1)}>›</button></div>
    <div className={s.grid}>
      {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(d => <span key={d}>{d}</span>)}
      {Array.from({ length: pad }, (_, i) => <span key={'x' + i} />)}
      {Array.from({ length: count }, (_, i) => { const d = `${month}-${String(i + 1).padStart(2, '0')}`, x = on(d)
        return <button key={d} className={[s.day, d === today && s.today, x.some(y => y.kind === 'evening') && s.evening, d === day && s.picked].filter(Boolean).join(' ')} style={d === day ? { outline: '2px solid var(--gold)' } : undefined} aria-label={`${longDate(d)}${x.length ? `, ${some(x.length, 'thing')}` : ''}`} onClick={() => setDay(d === day ? '' : d)}>{i + 1}{x.length > 0 && <i />}</button> })}
    </div>
    {!day && month === today.slice(0, 7) && late.length > 0 && <><h3 className={s.sec}>Still to do</h3>{items(late)}</>}
    <h3 className={s.sec}>{day ? longDate(day) : month === today.slice(0, 7) ? 'Coming up' : monthName(month)}</h3>
    {shown.length ? items(shown) : <p className={s.empty}>Nothing here.</p>}
    <button className={s.second} style={{ marginTop: 20 }} onClick={() => { setDate(day || today); setAdding(true) }}>Add something</button>
    {!nav && <p className={s.foot}><a href="/host/ix">The 2026 Reunion</a><button onClick={() => supabase.auth.signOut().then(() => window.location.assign('/host'))}>Sign out</button></p>}
  </>
}
export const CalendarApp = ({ nav, today = lagosToday() }) => <Shell at="calendar" nav={nav}>{p => <Calendar {...p} nav={nav} today={today} />}</Shell>

/* ─────────── The after-room ─────────── */
const KIND = { question: 'A question', member: 'Meet a member', help: 'Who can help?', together: 'Something to do together' }
const share = body => { if (!PRACTICE) window.open(`https://wa.me/?text=${encodeURIComponent(body)}`, '_blank', 'noopener') }
const meet = p => `Meet ${p.name}.\n\n${p.work ? `Work: ${p.work}\n` : ''}${p.help ? `Come to them for: ${p.help}\n` : ''}${p.meet ? `Would love to meet: ${p.meet}\n` : ''}\nIf you've sat at a table with ${p.name.split(' ')[0]}, tell us one thing you remember about them.`

function Post({ p, people, run, today }) {
  const [open, setOpen] = useState(false), [body, setBody] = useState(p.body), [replies, setReplies] = useState(p.replies ?? '')
  const members = people.filter(x => x.status === 'attended').sort((a, b) => a.name.localeCompare(b.name))
  return <li>
    <button className={s.row} aria-expanded={open} onClick={() => setOpen(!open)}><span className={s.who}><span className={s.name}>{KIND[p.kind]}</span><span className={s.meta}>{longDate(p.date)}, 7pm</span></span>
      <span className={p.posted_at ? s.right : p.date < today ? s.late : p.body.trim() ? s.gold : s.meta}>{p.posted_at ? (p.replies != null ? some(p.replies, 'reply', 'replies') : 'Posted') : p.date < today ? 'Not posted' : p.body.trim() ? 'Ready' : 'To write'}</span></button>
    {open && <div className={s.open}>
      {p.kind === 'member' && !p.posted_at && <Field label="Who? Ask them first"><select className={s.input} value="" onChange={e => setBody(meet(people.find(x => x.id === e.target.value)))}><option value="" disabled>Choose a member</option>{members.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}</select></Field>}
      {p.kind === 'question' && !p.posted_at && <Field label="Take a question from one of your themes"><select className={s.input} value="" onChange={e => setBody(`Good evening, good people. Here's one for tonight: ${e.target.value}\n\nI'll go first; do drop yours too.`)}><option value="" disabled>Choose a question</option>{THEMES.map(t => <option key={t.word} value={t.ask}>{t.word}: {t.ask}</option>)}</select></Field>}
      <Field label="Your post"><textarea className={s.input} rows={8} maxLength={2000} value={body} onChange={e => setBody(e.target.value)} /></Field>
      {body !== p.body && <button className={s.second} style={{ marginBottom: 10 }} onClick={() => run('post_save', { id: p.id, body })}>Save</button>}
      {!p.posted_at ? <button className={s.main} disabled={!body.trim()} onClick={() => { share(body); run('post_save', { id: p.id, body, posted: true }) }}>Post on WhatsApp</button>
        : <><Field label="How many different people replied?"><input className={s.input} inputMode="numeric" value={replies} onChange={e => setReplies(e.target.value.replace(/\D/g, '').slice(0, 4))} onBlur={() => String(replies) !== String(p.replies ?? '') && run('post_save', { id: p.id, replies })} /></Field>
          <button className={s.plain} onClick={() => run('post_save', { id: p.id, posted: false })}>I haven't posted this</button></>}
    </div>}
  </li>
}
function AfterRoom({ data, people, run, today }) {
  const posts = [...data.posts].sort((a, b) => a.date.localeCompare(b.date)), next = posts.filter(p => !p.posted_at && p.date >= addDays(today, -13)), past = posts.filter(p => !next.includes(p)).reverse()
  const ahead = posts.filter(p => p.date >= today).length
  return <>
    {!posts.length && <p className={s.note}>One post every Thursday at 7pm. I'll put in the next four with a draft for each; you change the words, then tap to post on the day.</p>}
    {next.length > 0 && <ul className={s.list}>{next.map(p => <Post key={p.id} p={p} people={people} run={run} today={today} />)}</ul>}
    {ahead < 4 && <button className={next.length ? s.second : s.main} style={{ marginTop: 20 }} onClick={() => run('posts_ready')}>Get the next four Thursdays ready</button>}
    {past.length > 0 && <><h3 className={s.sec}>Before</h3><ul className={s.list}>{past.map(p => <Post key={p.id} p={p} people={people} run={run} today={today} />)}</ul></>}
  </>
}
export const AfterRoomApp = ({ nav, today = lagosToday() }) => <Shell at="afterroom" nav={nav}>{p => <AfterRoom {...p} today={today} />}</Shell>

/* ─────────── Topics ─────────── */
function Topic({ t, headings, from, run }) {
  const [naming, setNaming] = useState(false), [name, setName] = useState('')
  return <li className={s.sent}>
    <span style={{ fontSize: 17 }}>{t.words}</span>{from && <span className={s.meta}>{from}</span>}
    {naming ? <><input className={s.input} aria-label="Name the new group" placeholder="Name the new group" autoFocus value={name} onChange={e => setName(e.target.value)} /><button className={s.main} disabled={!name.trim()} onClick={() => run('topic_group', { id: t.id, heading: name })}>Add the group</button></>
      : <select className={s.input} aria-label={`Group for ${t.words}`} value={t.heading_id || ''} onChange={e => (e.target.value === 'new' ? setNaming(true) : e.target.value === 'drop' ? run('topic_drop', { id: t.id }) : run('topic_group', { id: t.id, heading_id: e.target.value || null }))}>
        <option value="">Not in a group</option>{headings.map(g => <option key={g.id} value={g.id}>{g.name}</option>)}<option value="new">A new group</option><option value="drop">Remove this topic</option></select>}
  </li>
}
const Votes = ({ g, run }) => { const [v, setV] = useState(g.votes ?? ''); return <Field label={g.name}><input className={s.input} inputMode="numeric" placeholder="Votes" value={v} onChange={e => setV(e.target.value.replace(/\D/g, '').slice(0, 4))} onBlur={() => String(v) !== String(g.votes ?? '') && run('votes', { id: g.id, votes: v })} /></Field> }

const asking = `Good evening, good people. I'm putting our next evening together and I'd rather we talk about what you actually care about.\n\nHere are a few to start us off: ${TOPICS.slice(0, 5).map(t => t[0].toLowerCase() + t.slice(1)).join('; ').replace('japa', 'Japa').replace('children in lagos', 'children in Lagos')}.\n\nWhich of these would you come out for, and what's missing? You can tell me here or tap it on your own page.`
function Topics({ data, people, run, today }) {
  const [message, setMessage] = useState(asking), [words, setWords] = useState(''), [copied, setCopied] = useState(''), [edition, setEdition] = useState('')
  const who = id => people.find(p => p.id === id)?.name, size = g => data.topics.filter(t => t.heading_id === g.id).length
  const used = new Set(data.editions.map(e => e.theme)), headings = [...data.headings].sort((a, b) => size(b) - size(a) || a.name.localeCompare(b.name))
  const loose = data.topics.filter(t => !t.heading_id), top = headings.filter(g => size(g) && !used.has(g.name)).slice(0, 3)
  const coming = data.editions.filter(e => e.date > today && e.status !== 'closed'), won = headings.filter(g => g.votes).sort((a, b) => b.votes - a.votes)[0]
  const target = edition || coming.find(e => !e.theme)?.id || coming[0]?.id || ''
  const copy = async t => { try { await navigator.clipboard.writeText(t); setCopied(t) } catch { setCopied('') } }
  const row = t => <Topic key={t.id + (t.heading_id || '')} t={t} headings={headings} from={who(t.person_id)} run={run} />
  return <>
    {loose.length > 0 && <><h3 className={s.sec} style={{ marginTop: 6 }}>New</h3><ul className={s.list}>{loose.map(row)}</ul></>}
    {headings.filter(size).map(g => <details key={g.id}><summary className={s.row} style={{ listStyle: 'none' }}><span className={s.name}>{g.name}</span><span className={s.gold}>{some(size(g), 'topic')}</span></summary><ul className={s.list} style={{ paddingLeft: 16 }}>{data.topics.filter(t => t.heading_id === g.id).map(row)}</ul></details>)}
    <div style={{ marginTop: 22 }}><Field label="Add one you've heard"><input className={s.input} value={words} onChange={e => setWords(e.target.value)} /></Field>
      <button className={s.second} disabled={!words.trim()} onClick={async () => { if (await run('topic_add', { words })) setWords('') }}>Add</button></div>
    <h3 className={s.sec}>Ask the after-room</h3>
    <Field label="Your message"><textarea className={s.input} rows={9} value={message} onChange={e => setMessage(e.target.value)} /></Field>
    <button className={s.second} disabled={!message.trim()} onClick={() => share(message)}>Post on WhatsApp</button>
    {top.length > 1 && <><h3 className={s.sec}>The poll</h3>
      <p className={s.note}>Make a poll in the after-room and paste these in. Let people pick two.</p>
      {['What should our next evening be about?', ...top.map(g => g.name)].map((t, i) => <button key={t} className={s.row} onClick={() => copy(t)}><span>{t}</span><span className={s.gold}>{copied === t ? 'Copied' : 'Copy'}</span></button>)}
      <h3 className={s.sec}>How they voted</h3>{top.map(g => <Votes key={g.id + g.votes} g={g} run={run} />)}
      {won && coming.length > 0 && <><Field label="Use it for"><select className={s.input} value={target} onChange={e => setEdition(e.target.value)}>{coming.map(e => <option key={e.id} value={e.id}>{longDate(e.date)}{e.theme && `, now ${e.theme}`}</option>)}</select></Field>
        <Sure className={s.main} ask={`Make "${won.name}" the theme for ${dayMonth(coming.find(e => e.id === target).date)}? The others each get a table at the second sitting.`} yes="Make it the theme" onYes={() => run('use_theme', { id: won.id, edition_id: target })}>Make "{won.name}" the theme</Sure></>}</>}
  </>
}
export const TopicsApp = ({ nav, today = lagosToday() }) => <Shell at="topics" nav={nav}>{p => <Topics {...p} today={today} />}</Shell>
