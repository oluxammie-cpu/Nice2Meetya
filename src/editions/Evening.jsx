// The evening itself, run from the host's phone, and what follows it
import { useEffect, useState } from 'react'
import { Field, Sure, SendQueue, some, openWhatsApp } from '../host/ui.jsx'
import { people as peopleCall } from '../people/api.js'
import { first, NAME, LINK, fill } from '../people/lib.js'
import { standing, longDate, dayMonth, naira, nameOf } from '../../supabase/functions/_shared/terms.ts'
import { myName } from '../host/session.js'
import { PRACTICE } from '../lib/backend.js'
import { PARTS } from '../../supabase/functions/_shared/parts.ts'
import { Prepare, Part } from './Prepare.jsx'
import { Duties } from '../crew/CrewHost.jsx'
import s from '../people/People.module.css'

const list = names => (names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`)

export function Evening({ ed, data, people, run, openScreen, done }) {
  const [now, setNow] = useState(Date.now()), [tick, setTick] = useState(Date.now()), [line, setLine] = useState(''), [moved, setMoved] = useState(''), [ask, setAsk] = useState({ q: '', options: '' })
  const person = id => people.find(p => p.id === id)
  const booked = data.bookings.filter(b => b.edition_id === ed.id && b.status === 'reserved' && person(b.person_id)).sort((a, b) => !!a.arrived_at - !!b.arrived_at || person(a.person_id).name.localeCompare(person(b.person_id).name))
  const here = booked.filter(b => b.arrived_at), asks = here.filter(b => b.ask), kit = { pairs: [], spies: [], moments: [], notes: {}, ...ed.kit }, spies = here.filter(b => b.mission != null && kit.spies[b.mission])
  const on = ed.stage && ed.stage !== 'done', live = data.live?.edition_id === ed.id ? data.live : { count: 0 }
  // Every phone, the TV and this page stay in step while the evening is on
  useEffect(() => {
    if (!on) return
    let lock = null, off = false
    navigator.wakeLock?.request('screen').then(l => { if (off) l.release(); else lock = l }).catch(() => {})
    const t = setInterval(() => { if (!document.hidden) { run('overview'); setNow(Date.now()) } }, 6000)
    return () => { off = true; clearInterval(t); lock?.release?.() }
  }, [on])
  useEffect(() => setNow(Date.now()), [ed.stage_at])
  useEffect(() => { if (!ed.timer_ends_at) return; setTick(Date.now()); const t = setInterval(() => setTick(Date.now()), 1000); return () => clearInterval(t) }, [ed.timer_ends_at])
  const act = (action, body = {}) => run(action, { edition_id: ed.id, ...body })
  const open = what => (openScreen ? openScreen(what) : window.open(what === 'fishbowl' ? '/fishbowl' : `/room/${ed.screen_key}`, '_blank', 'noopener'))
  const site = PRACTICE ? 'maisondeslesnobles.com' : window.location.host
  const screen = <><button className={s.second} onClick={() => open('screen')}>Open the TV screen</button><p className={s.meta} style={{ textAlign: 'center', margin: '8px 0 18px' }}>{site}/room/{ed.screen_key}</p></>

  if (!ed.stage) {
    // Today, the doors come first; on any other day it's the preparation
    const today = ed.date === new Date(now + 3600e3).toISOString().slice(0, 10)
    const prepare = <Prepare ed={ed} act={act} said={booked.filter(b => b.topic).map(b => [person(b.person_id).name, b.topic])} last={[...data.editions].reverse().find(e => e.id !== ed.id && Object.keys(e.links || {}).length)?.links || {}} />
    const doors = <>
      <h3 className={s.sec}>{today ? 'Today' : 'On the day'}</h3>
      {today && <Duties ed={ed} data={data} act={act} />}
      {screen}
      <Sure className={s.main} disabled={!booked.length} ask="Open the doors? Guests' pages will change to the evening." yes="Open the doors" onYes={() => act('stage', { stage: 'doors' })}>Open the doors</Sure>
      {!booked.length && <p className={s.empty}>No one has reserved yet.</p>}
    </>
    return today ? <>{doors}<h3 className={s.sec}>What you prepared</h3>{prepare}</> : <>{prepare}{doors}</>
  }
  if (ed.stage === 'done') return <><p className={s.count}><span className={s.big}>{here.length}</span> came</p><p className={s.note}>That's a wrap. Everyone who came is now a member, and can see the people they sat with.</p><Duties ed={ed} data={data} act={act} />{done && <button className={s.main} onClick={done}>Thank them</button>}</>

  // One button moves the evening on. It skips anything that was never filled in.
  const seated = n => data.seats.some(x => x.edition_id === ed.id && x.round === n)
  const usable = k => ({ pairs: kit.pairs.length > 0, moments: kit.moments.length > 0, word: !!kit.word, stories: live.stories?.length > 0 })[k] ?? true
  const at = ed.run.indexOf(ed.stage), next = ed.run.slice(at + 1).find(usable), after = ed.run.slice(at + 1).find(k => usable(k) && !['tables', 'topics'].includes(k))
  const back = ed.run.slice(0, at).reverse().find(k => (k === 'tables' ? seated(1) : k === 'topics' ? seated(2) : usable(k)))
  const move = k => (k === 'tables' ? act('draw', { round: 1 }) : k === 'topics' ? act('draw', { round: 2 }) : act('stage', { stage: k }))
  const round = { tables: 1, topics: 2 }[ed.stage], seats = data.seats.filter(x => x.edition_id === ed.id && x.round === round), nos = [...new Set(seats.map(x => x.table_no))].sort((a, b) => a - b)
  const [part, mins] = PARTS[ed.stage], ran = ed.stage_at ? Math.max(0, Math.floor((now - Date.parse(ed.stage_at)) / 60000)) : 0, known = !PRACTICE && ed.stage_at
  const left = ed.timer_ends_at ? Math.max(0, Math.ceil((Date.parse(ed.timer_ends_at) - tick) / 1000)) : 0, few = ['tables', 'topics'].includes(next) && here.length < 4
  const until = ed.run.slice(at + 1, ed.run.indexOf('dinner')).filter(usable).reduce((t, k) => t + PARTS[k][1], 0)
  const i = ed.item_no, items = ed.stage === 'stories' ? live.stories || [] : kit[ed.stage] || [], m = ed.stage === 'moments' ? items[i] : null
  const Split = ({ options }) => <div className={s.split}>{options.map((o, n) => <p key={o}><span>{o}</span><b>{live.split?.[n] || 0}</b></p>)}</div>
  const Words = () => <p className={s.note}>{live.words?.length ? live.words.map(([w, n]) => (n > 1 ? `${w} (${n})` : w)).join(', ') : 'Waiting for the first word'}</p>
  const more = ['pairs', 'moments', 'stories'].includes(ed.stage) && i < items.length - 1
  const Step = () => <>{more && <button className={s.main} style={{ marginTop: 16 }} onClick={() => act('item', { no: i + 1 })}>Next one</button>}{i > 0 && <button className={s.plain} onClick={() => act('item', { no: i - 1 })}>Previous one</button>}</>

  // Everyone new gets introduced by whoever invited them; the rest are the host's to introduce
  const Intros = () => {
    const at = id => seats.find(x => x.person_id === id)?.table_no, fresh = here.map(b => person(b.person_id)).filter(p => p.status !== 'attended')
    const by = p => data.passes.find(x => x.edition_id === ed.id && x.person_id === p.id)?.invited_by, brought = fresh.filter(p => by(p) && at(by(p)) === at(p.id)), yours = fresh.filter(p => !brought.includes(p))
    return fresh.length > 0 && <><h3 className={s.sec}>Introductions</h3>{brought.map(p => <p key={p.id} className={s.note} style={{ marginBottom: 8 }}>{person(by(p))?.name} introduces {p.name}</p>)}{yours.length > 0 && <p className={s.note}>You introduce {list(yours.map(p => p.name))}</p>}</>
  }
  const Wrap = ({ className }) => <Sure className={className} ask={ed.stage === 'closing' ? 'Close the evening? Everyone who came sees the people they sat with, and your thank-you is ready to send.' : `Close the evening now? You haven't asked the closing question, which shapes the coffee groups.`} yes="That's a wrap" onYes={() => act('end')}>That's a wrap</Sure>

  return <>
    <h3 className={s.sec} style={{ marginTop: 0 }}>{part}</h3>
    <p className={ran > mins && known ? s.late : s.lead} style={{ textAlign: 'left', marginTop: -6 }}>{known ? `${some(ran, 'minute')} in; plan for ${mins}` : `Plan for ${mins} minutes`}</p>
    {round && ed.run.includes('dinner') && ed.run.indexOf('dinner') > at && <p className={s.ok}>Tell the kitchen: dinner {known ? `at about ${new Date(Math.max(now, Date.parse(ed.stage_at) + mins * 60000) + until * 60000).toLocaleTimeString('en-GB', { hour: 'numeric', minute: '2-digit', hour12: true, timeZone: 'Africa/Lagos' })}` : `in about ${mins + until} minutes`}.</p>}
    {kit.notes[ed.stage] && <p className={s.bubble}>{kit.notes[ed.stage]}</p>}
    <Duties ed={ed} data={data} act={act} />

    {ed.stage === 'doors' && <><p className={s.count}><span className={s.big}>{here.length}</span> of {booked.length} are in</p>{here.length >= 4 && here.length < booked.length && here.length >= booked.length * 0.7 && <p className={s.ok}>Enough people are in to start.</p>}{live.stories && <p className={s.lead}>{some(live.stories.length, 'story', 'stories')} sent in</p>}</>}
    {ed.stage === 'word' && <><h2 className={s.h}>{kit.word}</h2><Words /></>}
    {ed.stage === 'pairs' && items[i] && <><p className={s.meta} style={{ marginBottom: 6 }}>{i + 1} of {items.length}, {some(live.count, 'vote')}</p><h2 className={s.h}>{items[i][0]} or {items[i][1]}?</h2><Split options={items[i]} /><Step /></>}
    {m && <><p className={s.meta} style={{ marginBottom: 6 }}>{i + 1} of {items.length}</p><h2 className={s.h}>{m.h}</h2>
      {m.kind === 'guess' && <><p className={s.note}>{m.ask} {some(live.count, 'guess', 'guesses')} in.</p>{ed.reveal ? <p className={s.bubble}>{m.show}{live.closest?.length > 0 && `. Closest: ${list(live.closest)}`}</p> : <button className={s.second} onClick={() => act('reveal')}>Show the answer</button>}</>}
      {(m.kind !== 'guess' || ed.reveal) && <p className={s.note}>{m.q}</p>}{m.kind === 'side' && <Split options={[m.a, m.b]} />}{m.note && <p className={s.meta} style={{ lineHeight: 1.5, marginTop: 14 }}>{m.note}</p>}<Step /></>}
    {ed.stage === 'stories' && <><p className={s.meta} style={{ marginBottom: 8 }}>{Math.min(i + 1, items.length)} of {items.length}</p><p className={s.bubble}>{items[i]}</p><p className={s.note}>Read it out and take three or four guesses, then let the owner own up.</p><Step /></>}
    {ed.stage === 'fishbowl' && <><p className={s.note}>Two teams, one phone passed round. It keeps the score and the 60-second turns.</p><button className={s.second} style={{ marginBottom: 10 }} onClick={() => open('fishbowl')}>Open Fishbowl on this phone</button></>}
    {ed.stage === 'toast' && <h2 className={s.h}>{kit.toast || 'Raise a glass'}</h2>}
    {ed.stage === 'promise' && <p className={s.note}>They write on their phones. It's locked before it leaves them, so nobody can read it, you included.</p>}
    {round && nos.map(no => <section key={no} className={s.table}><h3>Table {no}{round === 2 && ed.table_topics[no - 1] ? `: ${ed.table_topics[no - 1]}` : ''}</h3><p>{seats.filter(x => x.table_no === no).map(x => person(x.person_id)?.name).sort().join(', ')}</p></section>)}
    {round === 1 && <Intros />}
    {round && nos.length > 0 && <Part title="Someone sat elsewhere?" state="Correct it"><Field label="Who"><select className={s.input} value={moved} onChange={e => setMoved(e.target.value)}><option value="">Choose a person</option>{here.map(b => <option key={b.id} value={b.person_id}>{person(b.person_id).name}</option>)}</select></Field>
      {moved && <Field label="Where they really sat"><select className={s.input} value={seats.find(x => x.person_id === moved)?.table_no || 0} onChange={async e => { if (await act('sat_at', { round, person_id: moved, table_no: Number(e.target.value) })) setMoved('') }}>{nos.map(no => <option key={no} value={no}>Table {no}</option>)}<option value={0}>Not at a table</option></select></Field>}</Part>}
    {round && <Sure className={s.plain} ask="Draw these tables again? People may have to move." yes="Draw again" onYes={() => act('draw', { round })}>Draw these again</Sure>}
    {ed.stage === 'closing' && <p className={s.note}>{data.answered[ed.id] || 0} of {here.length} have answered who they would have liked more time with. Their answers stay private; they shape the coffee groups.</p>}

    {next && <button className={more ? s.second : s.main} style={{ margin: '14px 0 10px' }} disabled={few} onClick={() => move(next)}>Next: {PARTS[next][0].toLowerCase()}</button>}
    {few && <p className={s.note}>Tables can be drawn once four people are in.</p>}
    {ed.stage === 'doors' && next !== after && after && <Sure className={s.plain} ask="Skip the small tables and keep everyone at one table tonight?" yes="Yes, one table" onYes={() => move(after)}>Keep everyone at one table</Sure>}
    {ed.stage === 'closing' && <Wrap className={s.main} />}

    {ed.stage === 'dinner' && ed.serving === 'choose' && ed.mains?.length > 0 && <Part title="Who ordered what" state={some(here.filter(b => b.main).length, 'plate')}>{ed.mains.map(m => [m.name, here.filter(b => b.main === m.name)]).filter(x => x[1].length).map(([n, xs]) => <p key={n} className={s.note}><b style={{ color: 'var(--gold)', fontWeight: 500 }}>{n}</b><br />{xs.map(b => person(b.person_id).name).join(', ')}</p>)}</Part>}
    {ed.stage === 'dinner' && <>{spies.length > 0 && <><h3 className={s.sec}>Spies, reveal yourselves</h3><p className={s.note}>They share what they found, never who.</p>{spies.map(b => <div key={b.id} className={s.row} style={{ cursor: 'default' }}><span className={s.who}><span>{person(b.person_id).name}</span><span className={s.meta}>{kit.spies[b.mission].title}</span></span></div>)}</>}
      {asks.length > 0 && <><h3 className={s.sec}>Asks to read out</h3>
        {asks.map(b => <label key={b.id} className={s.pick}><input type="checkbox" checked={b.ask_read} onChange={e => run('ask_read', { booking_id: b.id, read: e.target.checked })} /><span className={s.who}><span className={b.ask_read ? s.done : ''}>{b.ask}</span><span className={s.meta}>{person(b.person_id).name}</span></span></label>)}</>}</>}

    {['doors', 'tables'].includes(ed.stage) && kit.spies.length > 0 && <><h3 className={s.sec}>Spy missions</h3>
      {spies.map(b => <div key={b.id} className={s.row} style={{ cursor: 'default' }}><span className={s.who}><span>{person(b.person_id).name}</span><span className={s.meta}>{kit.spies[b.mission].title}</span></span></div>)}
      {spies.length < kit.spies.length && <button className={s.second} style={{ marginTop: 12 }} disabled={here.length < 4} onClick={() => act('missions')}>{spies.length ? 'Give out the rest' : 'Give out the missions'}</button>}</>}

    {ed.stage !== 'closing' && here.length < booked.length || ed.stage === 'doors' ? <><h3 className={s.sec}>Tap people in as they come</h3>
      {(ed.stage === 'doors' ? booked : booked.filter(b => !b.arrived_at)).map(b => { const p = person(b.person_id), owes = standing(b, b.paid, ed.date, ed.date)
        return <label key={b.id} className={s.pick}><input type="checkbox" checked={!!b.arrived_at} onChange={e => act('arrived', { booking_id: b.id, here: e.target.checked })} /><span className={s.who}><span>{p.name}</span>{owes.left > 0 && <span className={s.late} style={{ textAlign: 'left' }}>{naira(owes.left)} still to pay</span>}</span></label> })}</> : null}

    <h3 className={s.sec}>The room</h3>
    {ed.links?.playlist && <a className={s.second} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', textDecoration: 'none', marginBottom: 10 }} href={PRACTICE ? undefined : ed.links.playlist} target="_blank" rel="noreferrer">Playlist</a>}
    {screen}
    {left > 0 ? <div className={s.task} style={{ justifyContent: 'space-between', marginBottom: 14 }}><span className={s.big}>{Math.floor(left / 60)}:{String(left % 60).padStart(2, '0')}</span><button className={s.line} onClick={() => act('timer', { minutes: 0 })}>Stop</button></div>
      : <Field label="Start a countdown on the TV"><select className={s.input} value="" onChange={e => act('timer', { minutes: Number(e.target.value) })}><option value="" disabled>Choose how long</option>{[1, 2, 5, 10, 15, 20, 25, 35].map(x => <option key={x} value={x}>{some(x, 'minute')}</option>)}</select></Field>}
    {ed.asking ? <section className={s.table}><h3>You asked the room</h3><p style={{ marginBottom: 12 }}>{ed.asking.q}</p>{ed.asking.options.length ? <Split options={ed.asking.options} /> : <Words />}<button className={s.main} style={{ marginTop: 14 }} onClick={() => act('ask_room', { q: '' })}>Close the question</button></section>
      : <Part title="Ask the room a question" state="Phones and TV"><Field label="Your question"><input className={s.input} maxLength={200} value={ask.q} onChange={e => setAsk({ ...ask, q: e.target.value })} /></Field>
        <Field label="Choices, one on each line. Leave empty for one-word answers"><textarea className={s.input} rows={4} value={ask.options} onChange={e => setAsk({ ...ask, options: e.target.value })} /></Field>
        <button className={s.main} disabled={!ask.q.trim()} onClick={async () => { if (await act('ask_room', { q: ask.q, options: ask.options.split('\n') })) setAsk({ q: '', options: '' }) }}>Ask it</button></Part>}
    {ed.notice ? <div style={{ marginTop: 16 }}><p className={s.bubble}>{ed.notice}</p><button className={s.plain} onClick={() => act('notice', { notice: '' })}>Take this line down</button></div>
      : <Part title="Say something" state="Phones and TV"><Field label="One line"><input className={s.input} value={line} maxLength={160} onChange={e => setLine(e.target.value)} /></Field><button className={s.main} disabled={!line.trim()} onClick={async () => { if (await act('notice', { notice: line })) setLine('') }}>Show it</button></Part>}
    <Part title="Send someone their link" state="WhatsApp"><Field label="Who can't find it?"><select className={s.input} value="" onChange={e => { const p = person(e.target.value); openWhatsApp(fill(`Hi ${NAME}, here's your page for tonight: ${LINK}`, p), p.phone) }}><option value="" disabled>Choose a person</option>{booked.map(b => <option key={b.id} value={b.person_id}>{person(b.person_id).name}</option>)}</select></Field></Part>
    {back && <div style={{ marginTop: 16 }}><Sure className={s.plain} ask={`Go back to ${PARTS[back][0].toLowerCase()}?`} yes="Go back" onYes={() => act('stage', { stage: back })}>Back a step</Sure></div>}
    {ed.stage !== 'closing' && here.length > 0 && <Wrap className={s.plain} />}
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
  const [body, setBody] = useState(`Hi ${NAME}, thank you for coming; the evening was better for having you there. The people you sat with are on your page now, so do say hello to one or two of them this week: ${LINK}\n\n${myName()}`)
  const person = id => people.find(p => p.id === id)
  const booked = data.bookings.filter(b => b.edition_id === ed.id && b.status === 'reserved'), came = booked.filter(b => b.arrived_at).map(b => person(b.person_id)).filter(Boolean), missed = booked.filter(b => !b.arrived_at).map(b => person(b.person_id)).filter(Boolean)
  const owing = booked.filter(b => b.arrived_at && b.price_kobo > b.paid)
  const groups = data.coffees.filter(c => c.edition_id === ed.id).map((c, i) => ({ ...c, no: i + 1 })), kept = KEPT.filter(([k]) => data.kept[k])
  const log = (p, title, words) => peopleCall('log_whatsapp', { person_id: p.id, title, body: words }).catch(() => {})
  if (queue) return <SendQueue people={queue.people} words={queue.words} sent={(p, words) => log(p, queue.title, words)} done={all => { if (all && queue.key) run('plan_save', { key: queue.key, done: true }); setQueue(null) }} />
  if (ed.stage !== 'done') return <p className={s.empty}>Thank-yous and coffee groups come here once the evening has ended.</p>

  const write = (c, cups) => {
    const all = cups.filter(x => x.answer !== 'no').map(x => person(x.person_id)).filter(Boolean)
    setQueue({ people: all, title: `${nameOf(ed)} coffee`, words: p => fill(`Hi ${NAME}, I think you and ${list(all.filter(o => o.id !== p.id).map(o => first(o.name)))} would enjoy a proper conversation, so I've put you together for coffee on ${longDate(c.date)}${c.at_time && `, ${c.at_time}`} at ${c.place}. Everyone sorts out their own bill. Do let us know on your page if you can make it: ${LINK}\n\n${myName()}`, p) })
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
