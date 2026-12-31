// The evening itself, run from the host's phone, and what follows it
import { useEffect, useState } from 'react'
import { Field, Sure, SendQueue, some, openWhatsApp } from '../host/ui.jsx'
import { people as peopleCall } from '../people/api.js'
import { first, NAME, LINK, fill } from '../people/lib.js'
import { standing, longDate, dayMonth, naira, nameOf } from '../../supabase/functions/_shared/terms.ts'
import { PRACTICE } from '../lib/backend.js'
import { THEMES, KINDS, kitFor } from '../library/themes.js'
import s from '../people/People.module.css'

const list = names => (names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`)

// What each part of the evening is, and about how long it should run
const PARTS = { doors: ['Arrivals and games', 105], tables: ['First tables', 35], topics: ['Second tables', 25], pairs: ['This or That', 15], dinner: ['Dinner at the long table', 100], closing: ['Closing question', 15] }
const ORDER = Object.keys(PARTS)
const toLines = pairs => (pairs || []).map(p => p.join(' / ')).join('\n')
const toPairs = v => v.split('\n').map(l => l.split('/').map(x => x.trim())).filter(p => p.length === 2 && p[0] && p[1])

const Part = ({ title, state, children }) => <details className={s.part}><summary className={s.row}><span className={s.name}>{title}</span><span className={state ? s.gold : s.meta}>{state || 'To add'}</span></summary><div className={s.open}>{children}</div></details>

// The questions, pairs, missions and topics. Filled from a theme, then changed as the host likes.
const LINKS = [['playlist', 'Playlist'], ['menti', 'Mentimeter, where people vote'], ['menti_present', 'Mentimeter, your presenter page'], ['menti_embed', 'Mentimeter results, to show on the TV'], ['afterroom', 'After-room on WhatsApp']]
function Prepare({ ed, act, last }) {
  const start = k => ({ first: k.first || '', second: k.second || '', pairs: toLines(k.pairs), spies: k.spies || [], notes: k.notes || {} })
  const [f, setF] = useState(start(ed.kit || {})), [topics, setTopics] = useState([0, 1, 2, 3].map(i => ed.table_topics[i] || '')), [from, setFrom] = useState(THEMES.some(t => t.word === ed.theme) ? ed.theme : ''), [saved, setSaved] = useState(true), [links, setLinks] = useState(Object.keys(ed.links || {}).length ? ed.links : last)
  const put = patch => { setF(x => ({ ...x, ...patch })); setSaved(false) }, theme = THEMES.find(t => t.word === from), pairs = toPairs(f.pairs), named = topics.filter(t => t.trim())
  const spy = (i, patch) => put({ spies: f.spies.map((m, j) => (j === i ? { ...m, ...patch } : m)) })
  const Ask = ({ k }) => theme && <Field label={`Or take one from ${theme.word}`}><select className={s.input} value="" onChange={e => put({ [k]: e.target.value })}><option value="" disabled>Choose a question</option>{Object.entries(KINDS).map(([g, label]) => <optgroup key={g} label={label}>{theme.prompts[g].map(q => <option key={q}>{q}</option>)}</optgroup>)}</select></Field>
  const save = async () => { if (await act('kit', { kit: { ...f, pairs } }) && await act('table_topics', { topics }) && await act('links', { links })) setSaved(true) }
  return <>
    <Field label="Start from one of your themes"><select className={s.input} value={from} onChange={e => { setFrom(e.target.value); put({ ...start(kitFor(e.target.value)), notes: f.notes }) }}><option value="" disabled>Choose a theme</option>{THEMES.map(t => <option key={t.word} value={t.word}>{t.word}{t.word === 'Enough' ? ' (June 2026)' : ''}</option>)}</select></Field>
    <Part title="Questions" state={f.first && 'Ready'}>
      <Field label="At the first table"><textarea className={s.input} rows={3} maxLength={300} value={f.first} onChange={e => put({ first: e.target.value })} /></Field>{Ask({ k: 'first' })}
      <Field label="At the second table, if there are no topics"><textarea className={s.input} rows={3} maxLength={300} value={f.second} onChange={e => put({ second: e.target.value })} /></Field>{Ask({ k: 'second' })}
    </Part>
    <Part title="Topics for the second table" state={named.length > 1 && some(named.length, 'topic')}>
      <p className={s.note}>People choose one as they come in. With none, the second table is mixed like the first.</p>
      {topics.map((t, i) => <Field key={i} label={`Table ${i + 1}`}><input className={s.input} value={t} maxLength={80} onChange={e => { setTopics(topics.map((x, j) => (j === i ? e.target.value : x))); setSaved(false) }} /></Field>)}
    </Part>
    <Part title="This or That" state={pairs.length > 0 && some(pairs.length, 'pair')}>
      <Field label="One pair on each line, with a / between them"><textarea className={s.input} rows={8} value={f.pairs} onChange={e => put({ pairs: e.target.value })} /></Field>
    </Part>
    <Part title="Spy missions" state={f.spies.length > 0 && some(f.spies.length, 'mission')}>
      {f.spies.map((m, i) => <div key={i} style={{ marginBottom: 20 }}><Field label={`Mission ${i + 1}`}><input className={s.input} value={m.title} maxLength={60} placeholder="Its name" onChange={e => spy(i, { title: e.target.value })} /></Field><textarea className={s.input} aria-label={`What mission ${i + 1} asks`} rows={5} maxLength={500} value={m.brief} onChange={e => spy(i, { brief: e.target.value })} /><button className={s.plain} onClick={() => put({ spies: f.spies.filter((_, j) => j !== i) })}>Remove this mission</button></div>)}
      {f.spies.length < 6 && <button className={s.second} style={{ marginBottom: 10 }} onClick={() => put({ spies: [...f.spies, { title: '', brief: '' }] })}>Add a mission</button>}
    </Part>
    <Part title="Playlist, Mentimeter and links" state={LINKS.some(([k]) => links[k]) && some(LINKS.filter(([k]) => links[k]).length, 'link')}>
      {LINKS.map(([k, label]) => <Field key={k} label={label}><input className={s.input} type="url" inputMode="url" value={links[k] || ''} onChange={e => { setLinks({ ...links, [k]: e.target.value }); setSaved(false) }} /></Field>)}
    </Part>
    <Part title="Your notes for each part" state={Object.values(f.notes).some(Boolean) && 'Ready'}>
      <p className={s.note}>What to say, what to play, what not to forget. Only you see these.</p>
      {ORDER.map(k => <Field key={k} label={PARTS[k][0]}><textarea className={s.input} rows={3} maxLength={1500} value={f.notes[k] || ''} onChange={e => put({ notes: { ...f.notes, [k]: e.target.value } })} /></Field>)}
    </Part>
    {!saved && <button className={s.main} style={{ marginTop: 20 }} onClick={save}>Save</button>}
  </>
}

export function Evening({ ed, data, people, run, openScreen }) {
  const [now, setNow] = useState(Date.now()), [tick, setTick] = useState(Date.now()), [line, setLine] = useState('')
  const person = id => people.find(p => p.id === id)
  const booked = data.bookings.filter(b => b.edition_id === ed.id && b.status === 'reserved' && person(b.person_id)).sort((a, b) => !!a.arrived_at - !!b.arrived_at || person(a.person_id).name.localeCompare(person(b.person_id).name))
  const here = booked.filter(b => b.arrived_at), asks = here.filter(b => b.ask), kit = { pairs: [], spies: [], ...ed.kit }, spies = here.filter(b => b.mission != null && kit.spies[b.mission])
  const live = ed.stage && ed.stage !== 'done'
  // Every phone, the room's screen and this page stay in step while the evening is on
  useEffect(() => {
    if (!live) return
    let lock = null, off = false
    navigator.wakeLock?.request('screen').then(l => { if (off) l.release(); else lock = l }).catch(() => {})
    const t = setInterval(() => { if (!document.hidden) { run('overview'); setNow(Date.now()) } }, 10000)
    return () => { off = true; clearInterval(t); lock?.release?.() }
  }, [live])
  useEffect(() => setNow(Date.now()), [ed.stage_at])
  useEffect(() => { if (!ed.timer_ends_at) return; setTick(Date.now()); const t = setInterval(() => setTick(Date.now()), 1000); return () => clearInterval(t) }, [ed.timer_ends_at])
  const act = (action, body = {}) => run(action, { edition_id: ed.id, ...body }), to = stage => act('stage', { stage })
  const links = ed.links || {}, left = ed.timer_ends_at ? Math.max(0, Math.ceil((Date.parse(ed.timer_ends_at) - tick) / 1000)) : 0, lost = booked.filter(b => person(b.person_id).phone)
  const Out = ({ k, children }) => links[k] && <a className={s.line} href={PRACTICE ? undefined : links[k]} target="_blank" rel="noreferrer">{children}</a>
  const screen = <button className={s.second} style={{ marginBottom: 10 }} onClick={() => (openScreen ? openScreen(ed.screen_key) : window.open(`/room/${ed.screen_key}`, '_blank', 'noopener'))}>Open the room's screen</button>

  if (!ed.stage) return <>
    <Prepare ed={ed} act={act} last={[...data.editions].reverse().find(e => e.id !== ed.id && Object.keys(e.links || {}).length)?.links || {}} />
    <h3 className={s.sec}>On the day</h3>
    {screen}
    <Sure className={s.main} disabled={!booked.length} ask="Open the doors? Guests' pages will change to the evening." yes="Open the doors" onYes={() => to('doors')}>Open the doors</Sure>
    {!booked.length && <p className={s.empty}>No one has reserved yet.</p>}
  </>
  if (ed.stage === 'done') return <><p className={s.count}><span className={s.big}>{here.length}</span> came</p><p className={s.note}>The evening has ended. Everyone who came is now a member, and can see the people they sat with.</p></>

  const round = { tables: 1, topics: 2 }[ed.stage], seated = n => data.seats.some(x => x.edition_id === ed.id && x.round === n), seats = data.seats.filter(x => x.edition_id === ed.id && x.round === round), nos = [...new Set(seats.map(x => x.table_no))].sort((a, b) => a - b)
  const [part, mins] = PARTS[ed.stage], ran = ed.stage_at ? Math.max(0, Math.floor((now - Date.parse(ed.stage_at)) / 60000)) : 0, known = !PRACTICE && ed.stage_at
  const pair = kit.pairs[ed.pair_no], rest = kit.pairs.length > 0 ? 'pairs' : 'dinner'
  const before = ORDER.slice(0, ORDER.indexOf(ed.stage)).reverse().find(k => k === 'tables' ? seated(1) : k === 'topics' ? seated(2) : k === 'pairs' ? kit.pairs.length : true)
  return <>
    <h3 className={s.sec} style={{ marginTop: 0 }}>{part}</h3>
    <p className={ran > mins && known ? s.late : s.lead} style={{ textAlign: 'left', marginTop: -6 }}>{known ? `${some(ran, 'minute')} in; plan for ${mins}` : `Plan for ${mins} minutes`}</p>

    {kit.notes?.[ed.stage] && <p className={s.bubble}>{kit.notes[ed.stage]}</p>}
    {ed.stage === 'doors' && <><p className={s.count}><span className={s.big}>{here.length}</span> of {booked.length} are in</p>
      <button className={s.main} disabled={here.length < 4} onClick={() => act('draw', { round: 1 })}>Draw the first tables</button>
      <Sure className={s.plain} ask="Skip the small tables and keep everyone at one long table tonight?" yes="Yes, one long table" onYes={() => to(rest)}>Keep everyone at one table</Sure></>}
    {ed.stage === 'tables' && <>{kit.first && <p className={s.bubble}>{kit.first}</p>}<button className={s.main} onClick={() => act('draw', { round: 2 })}>Change tables</button></>}
    {ed.stage === 'topics' && <>{!ed.table_topics.length && kit.second && <p className={s.bubble}>{kit.second}</p>}<button className={s.main} onClick={() => to(rest)}>{rest === 'pairs' ? 'Start This or That' : 'Dinner is served'}</button></>}
    {ed.stage === 'pairs' && pair && <><p className={s.note}>Everyone moves to the side they pick. Ask one person on each side to defend it.</p>
      <p className={s.meta}>{ed.pair_no + 1} of {kit.pairs.length}</p><h2 className={s.h}>{pair[0]} or {pair[1]}?</h2>
      {ed.pair_no < kit.pairs.length - 1 && <button className={s.main} onClick={() => act('pair', { no: ed.pair_no + 1 })}>Next pair</button>}
      <button className={ed.pair_no < kit.pairs.length - 1 ? s.second : s.main} onClick={() => to('dinner')}>Dinner is served</button></>}
    {ed.stage === 'dinner' && <button className={s.main} onClick={() => to('closing')}>Ask the closing question</button>}
    {ed.stage === 'closing' && <><p className={s.note}>{data.answered[ed.id] || 0} of {here.length} have answered who they would have liked more time with. Their answers stay private; they shape the coffee groups.</p>
      <Sure className={s.main} ask="End the evening? Everyone who came becomes a member and sees the people they sat with." yes="End the evening" onYes={() => act('end')}>End the evening</Sure></>}

    {round && nos.map(no => <section key={no} className={s.table} style={no === nos[0] ? { marginTop: 14 } : undefined}><h3>Table {no}{round === 2 && ed.table_topics[no - 1] ? `: ${ed.table_topics[no - 1]}` : ''}</h3><p>{seats.filter(x => x.table_no === no).map(x => person(x.person_id)?.name).sort().join(', ')}</p></section>)}
    {round && <Sure className={s.plain} ask="Draw these tables again? People may have to move." yes="Draw again" onYes={() => act('draw', { round })}>Draw these again</Sure>}

    {ed.stage === 'dinner' && <>{spies.length > 0 && <><h3 className={s.sec}>Spies, reveal yourselves</h3><p className={s.note}>They share what they found, never who.</p>{spies.map(b => <div key={b.id} className={s.row} style={{ cursor: 'default' }}><span className={s.who}><span>{person(b.person_id).name}</span><span className={s.meta}>{kit.spies[b.mission].title}</span></span></div>)}</>}
      <h3 className={s.sec}>Asks to read out</h3>
      {asks.map(b => <label key={b.id} className={s.pick}><input type="checkbox" checked={b.ask_read} onChange={e => run('ask_read', { booking_id: b.id, read: e.target.checked })} /><span className={s.who}><span className={b.ask_read ? s.done : ''}>{b.ask}</span><span className={s.meta}>{person(b.person_id).name}</span></span></label>)}
      {!asks.length && <p className={s.empty}>No one here has written one.</p>}</>}

    {['doors', 'tables'].includes(ed.stage) && kit.spies.length > 0 && <><h3 className={s.sec}>Spy missions</h3>
      {spies.map(b => <div key={b.id} className={s.row} style={{ cursor: 'default' }}><span className={s.who}><span>{person(b.person_id).name}</span><span className={s.meta}>{kit.spies[b.mission].title}</span></span></div>)}
      {spies.length < kit.spies.length && <button className={s.second} style={{ marginTop: 12 }} disabled={here.length < 4} onClick={() => act('missions')}>{spies.length ? 'Give out the rest' : 'Give out the missions'}</button>}</>}

    {['doors', 'tables', 'topics'].includes(ed.stage) && <><h3 className={s.sec}>Tap people in as they come</h3>
      {booked.map(b => { const p = person(b.person_id), now = standing(b, b.paid, ed.date, ed.date)
        return <label key={b.id} className={s.pick}><input type="checkbox" checked={!!b.arrived_at} onChange={e => act('arrived', { booking_id: b.id, here: e.target.checked })} /><span className={s.who}><span>{p.name}</span>{now.left > 0 && <span className={s.late} style={{ textAlign: 'left' }}>{naira(now.left)} still to pay</span>}</span></label> })}</>}

    <h3 className={s.sec}>The room</h3>
    <div className={s.actions}><Out k="playlist">Playlist</Out><Out k="menti_present">Mentimeter</Out><a className={s.line} href={PRACTICE ? undefined : '/fishbowl'} target="_blank" rel="noreferrer">Fishbowl</a><Out k="afterroom">After-room</Out></div>
    {screen}
    {links.menti && <button className={ed.menti_on ? s.main : s.second} style={{ marginBottom: 10 }} onClick={() => act('menti', { on: !ed.menti_on })}>{ed.menti_on ? 'Close the vote on phones and the TV' : 'Put the Mentimeter vote on phones and the TV'}</button>}
    {left > 0 ? <div className={s.task} style={{ justifyContent: 'space-between', marginBottom: 14 }}><span className={s.big}>{Math.floor(left / 60)}:{String(left % 60).padStart(2, '0')}</span><button className={s.line} onClick={() => act('timer', { minutes: 0 })}>Stop</button></div>
      : <Field label="Start a countdown on the TV"><select className={s.input} value="" onChange={e => act('timer', { minutes: Number(e.target.value) })}><option value="" disabled>Choose how long</option>{[1, 2, 5, 10, 15, 20, 25, 35].map(m => <option key={m} value={m}>{some(m, 'minute')}</option>)}</select></Field>}
    {ed.stage !== 'closing' && lost.length > 0 && <Field label="Send someone their link again"><select className={s.input} value="" onChange={e => { const p = person(e.target.value); openWhatsApp(fill(`Hi ${NAME}, here's your page for tonight: ${LINK}`, p), p.phone) }}><option value="" disabled>Choose a person</option>{lost.map(b => <option key={b.id} value={b.person_id}>{person(b.person_id).name}</option>)}</select></Field>}
    {ed.notice ? <><p className={s.bubble}>{ed.notice}</p><button className={s.plain} onClick={() => act('notice', { notice: '' })}>Take this line down</button></>
      : <><Field label="Say something on every phone and the screen"><input className={s.input} value={line} maxLength={160} onChange={e => setLine(e.target.value)} /></Field>{line.trim() && <button className={s.main} onClick={async () => { if (await act('notice', { notice: line })) setLine('') }}>Show it</button>}</>}
    {before && <Sure className={s.plain} ask={`Go back to ${PARTS[before][0].toLowerCase()}?`} yes="Go back" onYes={() => to(before)}>Back a step</Sure>}
  </>
}

/* ─────────── After ─────────── */
const KEPT = [['business', 'did business'], ['advice', 'got advice'], ['referral', 'were referred or introduced'], ['touch', 'kept in touch']]

function Group({ c, no, cups, others, person, run, write }) {
  const [f, setF] = useState({ date: c.date || '', at_time: c.at_time, place: c.place }), up = k => e => setF({ ...f, [k]: e.target.value })
  const same = f.date === (c.date || '') && f.at_time === c.at_time && f.place === c.place, SAY = { yes: 'Coming', no: "Can't come", '': c.date ? 'No answer yet' : '' }
  return <section className={s.table}>
    <h3>Group {no}</h3>
    {cups.map(x => <div key={x.id} className={s.task} style={{ justifyContent: 'space-between', padding: '8px 0' }}>
      <span className={s.who}><span>{person(x.person_id)?.name}</span><span className={s.meta}>{[person(x.person_id)?.area, SAY[x.answer]].filter(Boolean).join(', ')}</span></span>
      {others.length > 0 && <select className={s.menu} aria-label={`Move ${person(x.person_id)?.name}`} value="" onChange={e => run('coffee_shift', { id: x.id, to: e.target.value })}><option value="" disabled>Move</option>{others.map(o => <option key={o.id} value={o.id}>To group {o.no}</option>)}</select>}
    </div>)}
    <div style={{ marginTop: 16 }}>
      <Field label="Where"><input className={s.input} value={f.place} onChange={up('place')} /></Field>
      <div className={s.two}><Field label="Day"><input className={s.input} type="date" value={f.date} onChange={up('date')} /></Field><Field label="Time"><input className={s.input} value={f.at_time} placeholder="4pm" onChange={up('at_time')} /></Field></div>
      {!same || !c.date || !c.place ? <button className={s.main} disabled={!f.date || !f.place.trim()} onClick={() => run('coffee_save', { id: c.id, ...f })}>Save</button>
        : <button className={s.main} onClick={() => write(c, cups)}>WhatsApp this group</button>}
    </div>
  </section>
}

export function After({ ed, data, people, run }) {
  const [queue, setQueue] = useState(null), [thanks, setThanks] = useState(false)
  const [body, setBody] = useState(`Hi ${NAME}, thank you for coming; the evening was better for having you there. The people you sat with are on your page now, so do say hello to one or two of them this week: ${LINK}\n\nSam`)
  const person = id => people.find(p => p.id === id)
  const booked = data.bookings.filter(b => b.edition_id === ed.id && b.status === 'reserved'), came = booked.filter(b => b.arrived_at).map(b => person(b.person_id)).filter(Boolean), missed = booked.filter(b => !b.arrived_at).map(b => person(b.person_id)).filter(Boolean)
  const owing = booked.filter(b => b.arrived_at && b.price_kobo > b.paid)
  const groups = data.coffees.filter(c => c.edition_id === ed.id).map((c, i) => ({ ...c, no: i + 1 })), kept = KEPT.filter(([k]) => data.kept[k])
  const log = (p, title, words) => peopleCall('log_whatsapp', { person_id: p.id, title, body: words }).catch(() => {})
  if (queue) return <SendQueue people={queue.people} words={queue.words} sent={(p, words) => log(p, queue.title, words)} done={all => { if (all && queue.key) run('plan_save', { key: queue.key, done: true }); setQueue(null) }} />
  if (ed.stage !== 'done') return <p className={s.empty}>Thank-yous and coffee groups come here once the evening has ended.</p>

  const write = (c, cups) => {
    const all = cups.filter(x => x.answer !== 'no').map(x => person(x.person_id)).filter(Boolean)
    setQueue({ people: all, title: `${nameOf(ed)} coffee`, words: p => fill(`Hi ${NAME}, I think you and ${list(all.filter(o => o.id !== p.id).map(o => first(o.name)))} would enjoy a proper conversation, so I've put you together for coffee on ${longDate(c.date)}${c.at_time && `, ${c.at_time}`} at ${c.place}. Everyone sorts out their own bill. Do let us know on your page if you can make it: ${LINK}\n\nSam`, p) })
  }
  return <>
    <p className={s.count}><span className={s.big}>{came.length}</span> came</p>
    {missed.length > 0 && <p className={s.lead}>Reserved but didn't come: {list(missed.map(p => p.name))}</p>}
    {owing.length > 0 && <p className={s.lead}>Came and still owe: {list(owing.map(b => `${person(b.person_id)?.name} ${naira(b.price_kobo - b.paid)}`))}</p>}
    <h3 className={s.sec}>Thank them</h3>
    {thanks ? <><Field label="Your message"><textarea className={s.input} rows={7} value={body} onChange={e => setBody(e.target.value)} /></Field>
      <button className={s.main} disabled={!came.length || !body.trim()} onClick={() => setQueue({ people: came, title: `${nameOf(ed)} thank-you`, key: `thanks:${ed.id}`, words: p => fill(body.trim(), p) })}>WhatsApp {some(came.length, 'person', 'people')}</button></>
      : <button className={s.second} onClick={() => setThanks(true)}>Write a thank-you</button>}
    <h3 className={s.sec}>Coffee groups</h3>
    {!groups.length ? <><p className={s.note}>Small groups of up to five who should talk more, chosen from what they told us at the end of the evening and the side of Lagos they live on.</p><button className={s.main} onClick={() => run('coffee_suggest', { edition_id: ed.id })}>Suggest the groups</button></>
      : <>{groups.map(c => <Group key={c.id + (c.date || '')} c={c} no={c.no} cups={data.cups.filter(x => x.coffee_id === c.id)} others={groups.filter(o => o.id !== c.id)} person={person} run={run} write={write} />)}
        {groups.every(c => !c.date) && <button className={s.plain} onClick={() => run('coffee_suggest', { edition_id: ed.id })}>Suggest different groups</button>}</>}
    {kept.length > 0 && <><h3 className={s.sec}>What has come of it, all evenings</h3><dl className={s.facts} style={{ marginTop: 0 }}>{kept.map(([k, t]) => <div key={k}><dt>{t[0].toUpperCase() + t.slice(1)}</dt><dd>{data.kept[k]}</dd></div>)}</dl></>}
  </>
}
