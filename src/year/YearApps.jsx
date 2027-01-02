// The host's year: the calendar, the after-room and themes
import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase.js'
import { PRETEND } from '../lib/backend.js'
import { Login } from '../reg/HostReg.jsx'
import { Field, Sure, HostNav, goTo, some } from '../host/ui.jsx'
import { people as peopleCall } from '../people/api.js'
import { editions as call } from '../editions/hostApi.js'
import { useSignedIn, recall, keep } from '../host/session.js'
import { calendar } from '../../supabase/functions/_shared/calendar.ts'
import { addDays, longDate, dayMonth, lagosToday } from '../../supabase/functions/_shared/terms.ts'
import { Numbers } from '../numbers/Numbers.jsx'
import { CrewList } from '../crew/CrewHost.jsx'
import { THEMES, kitFor } from '../library/themes.js'
import h from '../reg/Host.module.css'
import s from '../people/People.module.css'

function Shell({ at, nav, children }) {
  const { authed, checking } = useSignedIn()
  const [data, setData] = useState(() => recall('editions')), [more, setMore] = useState(() => recall('people')), people = more?.people || null, [err, setErr] = useState('')
  async function run(action, body) {
    setErr('')
    try { const r = await call(action, body); setData(keep('editions', r)); return r }
    catch (e) { setErr(e.message); window.scrollTo(0, 0); return null }
  }
  // The next person shows at once; the save goes on behind it
  const saveHistory = x => { setMore(m => ({ ...m, people: m.people.map(p => (p.id === x.id ? { ...p, attended: x.evenings, came_how: x.how, brought_by: x.brought_by, area: x.area, history_at: 'now' } : p)) })); return run('history', x).then(r => { if (!r) peopleCall('overview').then(y => setMore(keep('people', y))); return r }) }
  useEffect(() => { if (authed) { run('overview'); peopleCall('overview').then(r => setMore(keep('people', r))).catch(e => setErr(e.message)) } }, [authed])
  if (checking) return null
  if (!authed) return <div className={h.page}><Login redirect="/host" /></div>
  return <div className={h.page}><div className={h.col}>
    <HostNav at={at} nav={nav} />
    {err && <p className={s.err} role="alert">{err}</p>}
    {!data || !people ? !err && <p className={s.empty}>One moment</p> : children({ data, people, more, run, saveHistory })}
  </div></div>
}

/* ─────────── Calendar ─────────── */
const monthName = m => new Date(m + '-01T00:00:00Z').toLocaleDateString('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' })
const shift = (m, n) => { const d = new Date(m + '-01T00:00:00Z'); d.setUTCMonth(d.getUTCMonth() + n); return d.toISOString().slice(0, 7) }
const WHERE = { themes: 'Go to Themes', afterroom: 'Go to the after-room', editions: 'Open this edition' }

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
    {!PRETEND && <p className={s.foot}><a href="/host/ix">The 2026 Reunion</a><button onClick={() => supabase.auth.signOut().then(() => window.location.assign('/host'))}>Sign out</button></p>}
  </>
}
export const CalendarApp = ({ nav, today = lagosToday() }) => <Shell at="calendar" nav={nav}>{p => <Calendar {...p} nav={nav} today={today} />}</Shell>

/* ─────────── The after-room ─────────── */
const KIND = { question: 'A question', member: 'Meet a member', help: 'Who can help?', together: 'Something to do together', news: 'A word from us' }
const share = body => { if (!PRETEND) window.open(`https://wa.me/?text=${encodeURIComponent(body)}`, '_blank', 'noopener') }
const meet = p => `Meet ${p.name}.\n\n${p.work ? `Work: ${p.work}\n` : ''}${p.help ? `Come to them for: ${p.help}\n` : ''}${p.meet ? `Would love to meet: ${p.meet}\n` : ''}\nIf you've sat at a table with ${p.name.split(' ')[0]}, tell us one thing you remember about them.`

function Post({ p, people, run, today }) {
  const [open, setOpen] = useState(false), [body, setBody] = useState(p.body), [replies, setReplies] = useState(p.replies ?? '')
  const members = people.filter(x => x.status === 'attended').sort((a, b) => a.name.localeCompare(b.name))
  return <li>
    <button className={s.row} aria-expanded={open} onClick={() => setOpen(!open)}><span className={s.who}><span className={s.name}>{KIND[p.kind]}</span><span className={s.meta}>{longDate(p.date)}{p.kind !== 'news' && ', 7pm'}</span></span>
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

export const NumbersPage = ({ nav }) => <Shell at="numbers" nav={nav}>{p => <Numbers {...p} nav={nav} />}</Shell>
export const CrewPage = ({ nav }) => <Shell at="crew" nav={nav}>{p => <CrewList {...p} />}</Shell>

/* ─────────── Themes ─────────── */
const Votes = ({ g, run }) => { const [v, setV] = useState(g.votes || ''); return <Field label={g.name}><input className={s.input} inputMode="numeric" placeholder="Votes" value={v} onChange={e => setV(e.target.value.replace(/\D/g, '').slice(0, 4))} onBlur={() => Number(v || 0) !== g.votes && run('votes', { id: g.id, votes: v || 0 })} /></Field> }
const QUESTION = 'Which theme should our next evening go by?', lineOf = n => THEMES.find(t => t.word === n)?.about

function Look({ t, when }) {
  return <details><summary className={s.row} style={{ listStyle: 'none' }}><span className={s.who}><span className={s.name}>{t.word}</span><span className={s.meta} style={{ textAlign: 'left' }}>{t.about}</span></span>{when && <span className={s.right}>{when}</span>}</summary>
    <div className={s.open}><p className={s.note}>{t.ask}</p><dl className={s.facts} style={{ marginTop: 0 }}><div><dt>This or That</dt><dd>{t.pairs.map(p => <span key={p.join()} style={{ display: 'block' }}>{p.join(' / ')}</span>)}</dd></div></dl></div></details>
}

function Themes({ data, people, run, today }) {
  const coming = data.editions.filter(e => e.date > today && e.status !== 'closed' && !e.stage && e.run?.includes('topics')).sort((a, b) => a.date.localeCompare(b.date)), open = coming.filter(e => !e.theme)
  const [edition, setEdition] = useState(''), target = coming.find(e => e.id === edition) || open[0] || coming[0]
  const vote = data.headings.filter(g => g.votes != null).sort((a, b) => a.name.localeCompare(b.name)), won = [...vote].sort((a, b) => b.votes - a.votes)
  const when = t => (t.word === 'Enough' ? 'June 2026' : (e => e && dayMonth(e.date))(data.editions.find(e => e.theme === t.word))), free = THEMES.filter(t => !when(t))
  const [three, setThree] = useState(() => ['Loyalty', 'Luck', 'Help'].map(w => (free.some(t => t.word === w) ? w : ''))), [changing, setChanging] = useState(false), [copied, setCopied] = useState('')
  const [pick, setPick] = useState(''), choice = pick || (won[0]?.votes > (won[1]?.votes || 0) ? won[0].name : '')
  const copy = async t => { try { await navigator.clipboard.writeText(t); setCopied(t) } catch { setCopied('') } }
  const sent = data.topics.filter(t => !t.booking_id), who = id => people.find(p => p.id === id)?.name
  const settle = async () => { const t = THEMES.find(x => x.word === choice); if (await run('use_theme', { edition_id: target.id, theme: choice, about: t?.about || '', kit: t ? kitFor(choice) : {} })) { setPick(''); window.scrollTo(0, 0) } }
  return <>
    {target && (!vote.length || changing ? <>
      <h3 className={s.sec} style={{ marginTop: 6 }}>Three themes for members to vote on</h3>
      {three.map((w, i) => <Field key={i} label={lineOf(w) || 'Choose a theme'}><select className={s.input} aria-label={`Theme ${i + 1}`} value={w} onChange={e => setThree(three.map((x, j) => (j === i ? e.target.value : x)))}><option value="" disabled>Choose a theme</option>{free.filter(t => t.word === w || !three.includes(t.word)).map(t => <option key={t.word}>{t.word}</option>)}</select></Field>)}
      <button className={s.main} disabled={three.some(w => !w)} onClick={async () => { if (await run('ballot', { names: three })) setChanging(false) }}>Use these three</button>
      {changing && <button className={s.plain} onClick={() => setChanging(false)}>Cancel</button>}
    </> : <>
      <h3 className={s.sec} style={{ marginTop: 6 }}>Post the vote</h3>
      <p className={s.note}>Make a poll in the after-room and paste these in. Turn off “Allow multiple answers” so each person picks one.</p>
      {[QUESTION, ...vote.map(g => (lineOf(g.name) ? `${g.name}: ${lineOf(g.name)}` : g.name))].map(t => <button key={t} className={s.row} onClick={() => copy(t)}><span style={{ textAlign: 'left' }}>{t}</span><span className={s.gold}>{copied === t ? 'Copied' : 'Copy'}</span></button>)}
      <button className={s.plain} onClick={() => { setThree([0, 1, 2].map(i => vote[i]?.name || '')); setChanging(true) }}>Change the three</button>
      <h3 className={s.sec}>How they voted</h3>{vote.map(g => <Votes key={g.id + g.votes} g={g} run={run} />)}
      <h3 className={s.sec}>Choose the theme</h3>
      <Field label="Theme"><select className={s.input} value={choice} onChange={e => setPick(e.target.value)}><option value="" disabled>Choose a theme</option>{vote.map(g => <option key={g.id}>{g.name}</option>)}</select></Field>
      <Field label="For"><select className={s.input} value={target.id} onChange={e => setEdition(e.target.value)}>{coming.map(e => <option key={e.id} value={e.id}>{longDate(e.date)}{e.theme && `, now ${e.theme}`}</option>)}</select></Field>
      <Sure className={s.main} disabled={!choice} ask={`Make ${choice} the theme for ${dayMonth(target.date)}? Its questions, pairs and missions go into the evening, and you can change them there.`} yes="Make it the theme" onYes={settle}>{choice ? `Make ${choice} the theme` : 'Make it the theme'}</Sure>
    </>)}
    {sent.length > 0 && <><h3 className={s.sec}>Suggested by members</h3><ul className={s.list}>{sent.map(t => <li key={t.id} className={s.row} style={{ cursor: 'default' }}><span className={s.who}><span>{t.words}</span>{who(t.person_id) && <span className={s.meta} style={{ textAlign: 'left' }}>{who(t.person_id)}</span>}</span><button className={s.plain} style={{ width: 'auto' }} aria-label={`Remove ${t.words}`} onClick={() => run('topic_drop', { id: t.id })}>Remove</button></li>)}</ul></>}
    <h3 className={s.sec}>All your themes</h3>
    {THEMES.map(t => <Look key={t.word} t={t} when={when(t)} />)}
  </>
}
export const ThemesApp = ({ nav, today = lagosToday() }) => <Shell at="themes" nav={nav}>{p => <Themes {...p} today={today} />}</Shell>
