// The evening itself, run from the host's phone, and what follows it
import { useEffect, useState } from 'react'
import { Field, Sure, SendQueue, some } from '../host/ui.jsx'
import { people as peopleCall } from '../people/api.js'
import { first, NAME, LINK, fill } from '../people/lib.js'
import { standing, longDate, dayMonth, naira, nameOf } from '../../supabase/functions/_shared/terms.ts'
import s from '../people/People.module.css'

const list = names => (names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`)

export function Evening({ ed, data, people, run }) {
  const [topics, setTopics] = useState([0, 1, 2, 3].map(i => ed.table_topics[i] || '')), [kept, setKept] = useState(false)
  const person = id => people.find(p => p.id === id)
  const booked = data.bookings.filter(b => b.edition_id === ed.id && b.status === 'reserved' && person(b.person_id)).sort((a, b) => !!a.arrived_at - !!b.arrived_at || person(a.person_id).name.localeCompare(person(b.person_id).name))
  const here = booked.filter(b => b.arrived_at), asks = here.filter(b => b.ask)
  const live = ed.stage && ed.stage !== 'done'
  // Everyone's phone and this one stay in step while the evening is on
  useEffect(() => { if (!live) return; const t = setInterval(() => { if (!document.hidden) run('overview') }, 10000); return () => clearInterval(t) }, [live])
  const act = (action, body = {}) => run(action, { edition_id: ed.id, ...body })

  if (!ed.stage) return <>
    <h3 className={s.sec}>Topics for the second table</h3>
    <p className={s.note}>People choose one as they come in. Leave these empty and the second table is mixed like the first.</p>
    {topics.map((t, i) => <Field key={i} label={`Table ${i + 1}`}><input className={s.input} value={t} maxLength={80} onChange={e => { setTopics(topics.map((x, j) => (j === i ? e.target.value : x))); setKept(false) }} /></Field>)}
    <button className={s.second} onClick={async () => setKept(!!await act('table_topics', { topics }))}>{kept ? 'Saved' : 'Save the topics'}</button>
    <h3 className={s.sec}>On the day</h3>
    <Sure className={s.main} disabled={!booked.length} ask="Open the doors? Guests' pages will change to the evening." yes="Open the doors" onYes={() => act('stage', { stage: 'doors' })}>Open the doors</Sure>
    {!booked.length && <p className={s.empty}>No one has reserved yet.</p>}
  </>

  if (ed.stage === 'done') return <><p className={s.count}><span className={s.big}>{here.length}</span> came</p><p className={s.note}>The evening has ended. Everyone who came is now a member, and can see the people they sat with.</p></>

  const round = { tables: 1, topics: 2 }[ed.stage], seats = data.seats.filter(x => x.edition_id === ed.id && x.round === round), nos = [...new Set(seats.map(x => x.table_no))].sort((a, b) => a - b)
  return <>
    <p className={s.count}><span className={s.big}>{here.length}</span> of {booked.length} are in</p>

    {ed.stage === 'doors' && <button className={s.main} disabled={here.length < 4} onClick={() => act('draw', { round: 1 })}>Draw the tables</button>}
    {ed.stage === 'tables' && <><button className={s.main} onClick={() => act('draw', { round: 2 })}>Change tables</button><button className={s.plain} onClick={() => act('stage', { stage: 'dinner' })}>Go straight to dinner</button></>}
    {ed.stage === 'topics' && <button className={s.main} onClick={() => act('stage', { stage: 'dinner' })}>Dinner is served</button>}
    {ed.stage === 'dinner' && <button className={s.main} onClick={() => act('stage', { stage: 'closing' })}>Ask the closing question</button>}
    {ed.stage === 'closing' && <><p className={s.note}>{data.answered[ed.id] || 0} of {here.length} have answered who they would have liked more time with. Their answers stay private; they shape the coffee groups.</p>
      <Sure className={s.main} ask="End the evening? Everyone who came becomes a member and sees the people they sat with." yes="End the evening" onYes={() => act('end')}>End the evening</Sure></>}

    {round && nos.map(no => <section key={no} className={s.table}><h3>Table {no}{round === 2 && ed.table_topics[no - 1] ? `: ${ed.table_topics[no - 1]}` : ''}</h3><p>{seats.filter(x => x.table_no === no).map(x => person(x.person_id)?.name).sort().join(', ')}</p></section>)}
    {round && <Sure className={s.plain} ask="Draw these tables again? People may have to move." yes="Draw again" onYes={() => act('draw', { round })}>Draw these again</Sure>}

    {ed.stage === 'dinner' && <><h3 className={s.sec}>Asks to read out</h3>
      {asks.map(b => <label key={b.id} className={s.pick}><input type="checkbox" checked={b.ask_read} onChange={e => run('ask_read', { booking_id: b.id, read: e.target.checked })} /><span className={s.who}><span className={b.ask_read ? s.done : ''}>{b.ask}</span><span className={s.meta}>{person(b.person_id).name}</span></span></label>)}
      {!asks.length && <p className={s.empty}>No one here has written one.</p>}</>}

    {['doors', 'tables', 'topics'].includes(ed.stage) && <><h3 className={s.sec}>Tap people in as they come</h3>
      {booked.map(b => { const p = person(b.person_id), now = standing(b, b.paid, ed.date, ed.date)
        return <label key={b.id} className={s.pick}><input type="checkbox" checked={!!b.arrived_at} onChange={e => act('arrived', { booking_id: b.id, here: e.target.checked })} /><span className={s.who}><span>{p.name}</span>{now.left > 0 && <span className={s.late} style={{ textAlign: 'left' }}>{naira(now.left)} still to pay</span>}</span></label> })}</>}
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
  if (queue) return <SendQueue people={queue.people} words={queue.words} sent={(p, words) => log(p, queue.title, words)} done={() => setQueue(null)} />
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
      <button className={s.main} disabled={!came.length || !body.trim()} onClick={() => setQueue({ people: came, title: `${nameOf(ed)} thank-you`, words: p => fill(body.trim(), p) })}>WhatsApp {some(came.length, 'person', 'people')}</button></>
      : <button className={s.second} onClick={() => setThanks(true)}>Write a thank-you</button>}
    <h3 className={s.sec}>Coffee groups</h3>
    {!groups.length ? <><p className={s.note}>Small groups of up to five who should talk more, chosen from what they told us at the end of the evening and the side of Lagos they live on.</p><button className={s.main} onClick={() => run('coffee_suggest', { edition_id: ed.id })}>Suggest the groups</button></>
      : <>{groups.map(c => <Group key={c.id + (c.date || '')} c={c} no={c.no} cups={data.cups.filter(x => x.coffee_id === c.id)} others={groups.filter(o => o.id !== c.id)} person={person} run={run} write={write} />)}
        {groups.every(c => !c.date) && <button className={s.plain} onClick={() => run('coffee_suggest', { edition_id: ed.id })}>Suggest different groups</button>}</>}
    {kept.length > 0 && <><h3 className={s.sec}>What has come of it, all evenings</h3><dl className={s.facts} style={{ marginTop: 0 }}>{kept.map(([k, t]) => <div key={k}><dt>{t[0].toUpperCase() + t.slice(1)}</dt><dd>{data.kept[k]}</dd></div>)}</dl></>}
  </>
}
