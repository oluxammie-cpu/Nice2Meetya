// Editions: the date, the price and its rules, who is invited and who has paid.
import { useEffect, useState } from 'react'
import { Login } from '../reg/HostReg.jsx'
import { Field, Sure, SendQueue, HostNav, some, openWhatsApp } from '../host/ui.jsx'
import { people as peopleCall } from '../people/api.js'
import { first, groups, NAME, LINK, fill } from '../people/lib.js'
import { editions as call } from './hostApi.js'
import { useSignedIn, recall, keep, myName } from '../host/session.js'
import { THEMES, kitFor } from '../library/themes.js'
import { Part } from './Prepare.jsx'
import { Evening, After } from './Evening.jsx'
import { NewPast, PastEvening, pastEvenings, over, yearDate } from './Past.jsx'
import { deadlines, halfOf, standing, longDate, dayMonth, naira, lagosToday, nameOf } from '../../supabase/functions/_shared/terms.ts'
import h from '../reg/Host.module.css'
import s from '../people/People.module.css'

const LABEL = { draft: 'Draft', open: 'Shown', closed: 'Closed' }
const BLANK = { theme: '', about: '', date: '', doors: '4pm', dinner: '7pm', serving: 'buffet', venue: '', price_kobo: 4500000, deposit_kobo: 1000000, seats: 20, guests_each: 1, opens_members: '', opens_waitlist: '', half_days: 14, move_days: 7, full_days: 2, status: 'draft' }

/* ─────────── The date, the price and the rules ─────────── */
const Num = ({ value, set, money }) => <input className={s.input} inputMode="numeric" value={money && value !== '' ? Number(value).toLocaleString('en-NG') : value} onChange={e => set(e.target.value.replace(/\D/g, '').slice(0, 9))} />
const toForm = e => ({ ...e, mains: (e.mains || []).map(m => (m.note ? `${m.name} / ${m.note}` : m.name)).join('\n'), price: String(e.price_kobo / 100), deposit: String(e.deposit_kobo / 100), member: e.member_price_kobo ? String(e.member_price_kobo / 100) : '', opens_members: e.opens_members || '', opens_waitlist: e.opens_waitlist || '' })

function Details({ ed, run, saved }) {
  const [f, setF] = useState(toForm(ed)), [own, setOwn] = useState(!!ed.theme && !THEMES.some(t => t.word === ed.theme))
  const put = k => v => setF({ ...f, [k]: v }), up = k => e => put(k)(e.target.value)
  const ok = f.date && [f.half_days, f.move_days, f.full_days].every(v => String(v) !== '')
  const d = ok ? deadlines(f.date, { half_days: +f.half_days, move_days: +f.move_days, full_days: +f.full_days }) : {}
  const rule = (label, k, date) => <Field label={`${label}, days before${date ? ` (${dayMonth(date)})` : ''}`}><Num value={f[k]} set={put(k)} /></Field>
  async function save() {
    const { price, deposit, member, mains, ...rest } = f
    const r = await run('save_edition', { edition: { ...rest, mains: mains.split('\n').map(l => { const [name, ...note] = l.split('/'); return { name: name.trim(), note: note.join('/').trim() } }), price_kobo: price * 100, deposit_kobo: deposit * 100, member_price_kobo: member ? member * 100 : null } })
    if (r) saved(r)
  }
  return <>
    <Field label="Theme"><select className={s.input} value={own ? 'own' : f.theme} onChange={e => { const t = THEMES.find(x => x.word === e.target.value); setOwn(e.target.value === 'own'); setF({ ...f, theme: t ? t.word : '', about: t ? t.about : '', kit: t && !f.kit?.first ? kitFor(t.word) : f.kit }) }}><option value="">Not chosen yet</option>{THEMES.map(t => <option key={t.word}>{t.word}</option>)}<option value="own">A new one</option></select></Field>
    {own && <Field label="Its name"><input className={s.input} value={f.theme} onChange={up('theme')} /></Field>}
    <Field label="The theme in a sentence, for your guests"><textarea className={s.input} rows={2} maxLength={200} value={f.about} onChange={up('about')} /></Field>
    <Field label="Date"><input className={s.input} type="date" value={f.date} onChange={up('date')} /></Field>
    <div className={s.two}>
      <Field label="Doors"><input className={s.input} value={f.doors} onChange={up('doors')} /></Field>
      <Field label="Dinner"><input className={s.input} value={f.dinner} onChange={up('dinner')} /></Field>
    </div>
    <Field label="Venue"><input className={s.input} value={f.venue} onChange={up('venue')} /></Field>
    <div className={s.two}>
      <Field label="Seats"><Num value={f.seats} set={put('seats')} /></Field>
      <Field label="People each member can invite"><Num value={f.guests_each} set={put('guests_each')} /></Field>
    </div>
    <h3 className={s.sec}>Dinner</h3>
    <Field label="Dinner is"><select className={s.input} value={f.serving} onChange={up('serving')}><option value="buffet">A buffet; guests serve themselves</option><option value="choose">Served; guests choose a main ahead</option></select></Field>
    <Field label="What's on the menu, one on each line. Add a / to describe it. Guests see this before they pay"><textarea className={s.input} rows={6} placeholder={'Efo riro / Spinach stew with pounded yam'} value={f.mains} onChange={up('mains')} /></Field>
    <h3 className={s.sec}>Price</h3>
    <div className={s.two}>
      <Field label="Price, ₦"><Num money value={f.price} set={put('price')} /></Field>
      <Field label="Reserves a seat, ₦"><Num money value={f.deposit} set={put('deposit')} /></Field>
    </div>
    <Field label="Members pay, ₦ (leave empty if it's the same)"><Num money value={f.member} set={put('member')} /></Field>
    {rule(`At least ${naira(halfOf((Number(f.price) || 0) * 100))} paid`, 'half_days', d.half)}
    {rule('Last day to move their money', 'move_days', d.move)}
    {rule('Everything paid', 'full_days', d.full)}
    <h3 className={s.sec}>Opening</h3>
    <Field label="Seats open to members"><input className={s.input} type="date" value={f.opens_members} onChange={up('opens_members')} /></Field>
    <Field label="Seats open to the waitlist"><input className={s.input} type="date" value={f.opens_waitlist} onChange={up('opens_waitlist')} /></Field>
    <Field label="This edition is"><select className={s.input} value={f.status} onChange={up('status')}>
      <option value="draft">A draft; guests can't see it</option><option value="planned">Date announced; nobody can book yet</option><option value="open">Shown to guests</option><option value="closed">Closed</option>
    </select></Field>
    <button className={s.main} onClick={save}>Save</button>
  </>
}

/* ─────────── What the kitchen needs ─────────── */
function Dinner({ ed, live }) {
  if (ed.serving !== 'choose') {
    const no = live.filter(x => x.b.diet), say = `Dinner for ${longDate(ed.date)}, ${ed.dinner}: ${live.length} people.${no.length ? `\n\nPlease note\n${no.map(x => `${x.p.name}: ${x.b.diet}`).join('\n')}` : ''}`
    return <Part title="For the kitchen" state={some(live.length, 'person', 'people')}>
      {no.length > 0 && <dl className={s.facts} style={{ marginTop: 0 }}>{no.map(x => <div key={x.b.id}><dt>{x.p.name} doesn't eat</dt><dd>{x.b.diet}</dd></div>)}</dl>}
      <button className={s.main} onClick={() => openWhatsApp(say, '')}>WhatsApp this to the venue</button>
    </Part>
  }
  const chosen = live.filter(x => x.b.main), waiting = live.filter(x => !x.b.main), counts = ed.mains.map(m => [m.name, chosen.filter(x => x.b.main === m.name)]).filter(x => x[1].length)
  const diets = live.filter(x => x.b.diet), words = `Dinner for ${longDate(ed.date)}, ${ed.dinner}\n\n${counts.map(([n, xs]) => `${xs.length} x ${n}: ${xs.map(x => x.p.name).join(', ')}`).join('\n')}${diets.length ? `\n\nPlease note\n${diets.map(x => `${x.p.name}: ${x.b.diet}`).join('\n')}` : ''}`
  return <Part title="Dinner orders" state={`${chosen.length} of ${live.length} in`}>
    <dl className={s.facts} style={{ marginTop: 0 }}>{counts.map(([n, xs]) => <div key={n}><dt>{xs.length} x {n}</dt><dd>{xs.map(x => x.p.name).join(', ')}</dd></div>)}{diets.map(x => <div key={x.b.id}><dt>{x.p.name} doesn't eat</dt><dd>{x.b.diet}</dd></div>)}{waiting.length > 0 && <div><dt>Yet to choose</dt><dd>{waiting.map(x => x.p.name).join(', ')}</dd></div>}</dl>
    <button className={s.main} disabled={!chosen.length} onClick={() => openWhatsApp(words, '')}>WhatsApp this to the venue</button>
  </Part>
}

/* ─────────── Bookings ─────────── */
function Bookings({ ed, data, people, run, today }) {
  const [open, setOpen] = useState('')
  const [to, setTo] = useState('')
  const [said, setSaid] = useState('')
  const rows = data.bookings.filter(b => b.edition_id === ed.id && ['reserved', 'released'].includes(b.status))
    .map(b => ({ b, p: people.find(p => p.id === b.person_id), now: standing(b, b.paid, ed.date, today) })).filter(x => x.p)
    .filter(x => x.b.status === 'reserved' || x.b.paid > 0)
    .sort((x, y) => (x.b.status === 'released') - (y.b.status === 'released') || y.now.late - x.now.late || y.now.left - x.now.left || x.p.name.localeCompare(y.p.name))
  const live = rows.filter(x => x.b.status === 'reserved')
  const others = data.editions.filter(e => e.id !== ed.id && e.date > today && e.status !== 'closed')
  const sum = k => live.reduce((t, x) => t + k(x), 0)
  const canMove = b => others.length > 0 && !b.moved_from && today <= deadlines(ed.date, b).move
  const noWord = b => canMove(b)
    ? `If something has come up, just reach out on or before ${longDate(deadlines(ed.date, b).move)} and you can move what you've paid to a later edition, so you don't forfeit it.`
    : "If something has come up, just reach out before the day so a friend can have your seat and you don't forfeit what you've paid."
  const nudge = ({ b, p, now }) => `Hi ${first(p.name)}, trust you're doing great! Your seat for ${longDate(ed.date)} is still being held for you; ${now.late ? `${naira(now.owes)} was due on or before ${dayMonth(now.due)}, so do sort it out as soon as you can so we can keep it for you.` : `${naira(now.owes)} is due on or before ${longDate(now.due)}.`} You can pay here: ${fill(LINK, p)}\n\n${noWord(b)}\n\nNice2Meetya!`

  return <>
    <p className={s.count}><span className={s.big}>{live.length}</span> of {ed.seats} seats reserved</p>
    {live.length > 0 && <p className={s.lead}>{naira(sum(x => x.b.paid))} paid, {naira(sum(x => x.now.left))} to come</p>}
    {live.length > 0 && <p className={s.lead} style={{ marginTop: -14 }}>{live.filter(x => x.p.status === 'attended').length} have been before, {live.filter(x => x.p.status !== 'attended').length} new</p>}
    {said && <p className={s.ok} role="status">{said}</p>}
    {(ed.serving !== 'choose' || ed.mains?.length > 0) && live.length > 0 && <Dinner ed={ed} live={live} />}
    <ul className={s.list}>
      {rows.map(x => {
        const { b, p, now } = x, gone = b.status === 'released'
        return <li key={b.id}>
          <button className={s.row} aria-expanded={open === b.id} onClick={() => { setOpen(open === b.id ? '' : b.id); setTo(''); setSaid('') }}>
            <span className={s.who}><span className={s.name}>{p.name}</span><span className={s.meta}>{naira(b.paid)} paid</span></span>
            {gone ? <span className={s.right}>Seat let go</span> : !now.left ? <span className={s.gold}>Paid in full</span>
              : <span className={now.late ? s.late : s.right}>{naira(now.owes)}<br />{now.late ? 'was due' : 'by'} {dayMonth(now.due)}</span>}
          </button>
          {open === b.id && <div className={s.open}>
            {!gone && b.topic && <p className={s.note}>Would love to talk about: {b.topic}</p>}
            {!gone && b.ask && <p className={s.note}>Could use help with: {b.ask}</p>}
            {!gone && now.left > 0 && <button className={s.main} onClick={() => { openWhatsApp(nudge(x), p.phone); peopleCall('log_whatsapp', { person_id: p.id, title: `${nameOf(ed)} payment`, body: nudge(x) }).catch(() => {}); setSaid(`A reminder for ${first(p.name)} is ready in WhatsApp.`) }}>Remind {first(p.name)}</button>}
            {others.length > 0 && <Field label="Move them, with what they've paid, to"><select className={s.input} value={to} onChange={e => setTo(e.target.value)}><option value="">Choose an edition</option>{others.map(e => <option key={e.id} value={e.id}>{e.theme ? `${e.theme}, ${dayMonth(e.date)}` : longDate(e.date)}</option>)}</select></Field>}
            {to && <button className={s.main} onClick={async () => { if (await run('move', { booking_id: b.id, edition_id: to })) { setOpen(''); setSaid(`${p.name} has moved.`) } }}>Move {first(p.name)}</button>}
            {!gone && <Sure className={s.danger} ask={`Let ${first(p.name)}'s seat go? Someone else can then take it. ${canMove(b) ? `The ${naira(b.paid)} stays on record, and it can still be moved to another edition.` : `If you've had no word from them, they forfeit the ${naira(b.paid)}. You can still move it to another edition if you choose to.`}`} yes="Let it go" onYes={async () => { if (await run('release', { booking_id: b.id })) setSaid(`${first(p.name)}'s seat is free.`) }}>Let this seat go</Sure>}
          </div>}
        </li>
      })}
    </ul>
    {!rows.length && <p className={s.empty}>No one has reserved yet.</p>}
  </>
}

/* ─────────── Invitations ─────────── */
const opening = ed => `Hi ${NAME}, trust you're doing great!\n\nNice2Meetya! is back on ${ed.date ? longDate(ed.date) : ''}${ed.theme ? `; the theme is ${ed.theme}` : ''}, and I'd really love to have you at the table. I've kept a seat for you here: ${LINK}\n\n${myName()}`
function Invitations({ ed, data, people, run }) {
  const [group, setGroup] = useState('attended')
  const [picked, setPicked] = useState(null) // null: everyone in the group
  const [adding, setAdding] = useState(false)
  const [body, setBody] = useState(opening(ed))
  const [sending, setSending] = useState(false)
  const passes = data.passes.filter(x => x.edition_id === ed.id)
  const booked = new Set(data.bookings.filter(b => b.edition_id === ed.id && b.status === 'reserved').map(b => b.person_id))
  const invited = new Set(passes.map(x => x.person_id))
  const person = id => people.find(p => p.id === id)
  const waiting = passes.filter(x => !x.sent_at && !booked.has(x.person_id) && person(x.person_id) && !person(x.person_id).no_invites)

  if (sending) return <SendQueue people={waiting.map(x => person(x.person_id))} words={p => fill(body.trim(), p)} done={() => setSending(false)}
    sent={(p, words) => { run('mark_sent', { pass_id: passes.find(x => x.person_id === p.id).id }); peopleCall('log_whatsapp', { person_id: p.id, title: `${nameOf(ed)} invitation`, body: words }).catch(() => {}) }} />

  if (adding) {
    const all = groups(people.filter(p => !invited.has(p.id) && !p.no_invites), true), g = all.find(x => x.key === group) || all[0]
    const chosen = g.people.filter(p => !picked || picked.has(p.id))
    const flip = id => { const n = new Set(chosen.map(p => p.id)); n.has(id) ? n.delete(id) : n.add(id); setPicked(n) }
    return <>
      <Field label="Choose from"><select className={s.input} value={g.key} onChange={e => { setGroup(e.target.value); setPicked(null) }}>{all.map(x => <option key={x.key} value={x.key}>{x.label} ({x.people.length})</option>)}</select></Field>
      {g.people.map(p => <label key={p.id} className={s.pick}><input type="checkbox" checked={chosen.includes(p)} onChange={() => flip(p.id)} /><span className={s.who}><span>{p.name}</span>{p.work && <span className={s.meta}>{p.work}</span>}</span></label>)}
      {!g.people.length && <p className={s.empty}>Everyone here is invited already.</p>}
      <button className={s.main} style={{ marginTop: 20 }} disabled={!chosen.length} onClick={async () => { if (await run('invite', { edition_id: ed.id, person_ids: chosen.map(p => p.id) })) { setAdding(false); setPicked(null) } }}>Invite {some(chosen.length, 'person', 'people')}</button>
      <button className={s.plain} onClick={() => setAdding(false)}>Cancel</button>
    </>
  }

  const later = id => { const e = data.editions.find(e => e.id === id); return e ? dayMonth(e.date) : 'a later one' }
  const say = x => booked.has(x.person_id) ? 'Reserved' : x.answer === 'later' ? `Prefers ${later(x.later_id)}`
    : x.answer === 'unsure' ? 'Not sure yet' : person(x.person_id).no_invites ? 'Asked us to stop' : x.sent_at ? 'Sent' : 'Not sent'
  return <>
    {ed.status !== 'open' && <p className={s.note}>This edition is {ed.status === 'closed' ? 'closed' : ed.status === 'planned' ? 'announced, not open' : 'still a draft'}, so the links won't show it yet. Set it to Shown to guests under Details first.</p>}
    <button className={waiting.length ? s.second : s.main} onClick={() => setAdding(true)}>Invite people</button>
    {waiting.length > 0 && <div style={{ marginTop: 22 }}>
      <Field label="Your invitation"><textarea className={s.input} rows={8} value={body} onChange={e => setBody(e.target.value)} /></Field>
      <p className={s.label}>How {first(person(waiting[0].person_id).name)} will see it</p><div className={s.bubble}>{fill(body.trim(), person(waiting[0].person_id))}</div>
      {!body.includes(LINK) && <p className={s.err}>Your message has lost {LINK}, so they won't be able to reserve.</p>}
      <button className={s.main} disabled={ed.status !== 'open' || !body.includes(LINK)} onClick={() => setSending(true)}>WhatsApp {some(waiting.length, 'invitation')}</button>
    </div>}
    <ul className={s.list} style={{ marginTop: 14 }}>
      {passes.filter(x => person(x.person_id)).sort((a, b) => person(a.person_id).name.localeCompare(person(b.person_id).name)).map(x => <li key={x.id} className={s.row} style={{ cursor: 'default' }}>
        <span className={s.who}><span className={s.name}>{person(x.person_id).name}</span>{x.invited_by && <span className={s.meta}>Invited by {person(x.invited_by)?.name || 'a member'}</span>}</span>
        <span className={booked.has(x.person_id) ? s.gold : s.right}>{say(x)}</span></li>)}
    </ul>
    {!passes.length && <p className={s.empty}>No one has been invited yet.</p>}
  </>
}

/* ─────────── Tell everyone the date has moved ─────────── */
function Tell({ ed, data, people, done }) {
  const [body, setBody] = useState(`Hi ${NAME}, trust you're doing great!\n\nWe've had to move Nice2Meetya!${ed.theme && `: ${ed.theme}`}; it now holds on ${longDate(ed.date)}. Your seat and everything you've paid move with it, and your page has the new dates: ${LINK}\n\nIf the new date doesn't work for you, let us know and we'll sort it out.\n\nNice2Meetya!`)
  const [go, setGo] = useState(false)
  const booked = data.bookings.filter(b => b.edition_id === ed.id && b.status === 'reserved').map(b => people.find(p => p.id === b.person_id)).filter(Boolean)
  if (go) return <SendQueue people={booked} words={p => fill(body, p)} sent={(p, words) => peopleCall('log_whatsapp', { person_id: p.id, title: `${nameOf(ed)} new date`, body: words }).catch(() => {})} done={done} />
  return <>
    <h2 className={s.h}>Tell those who have booked</h2>
    <Field label="Your message"><textarea className={s.input} rows={10} value={body} onChange={e => setBody(e.target.value)} /></Field>
    <button className={s.main} disabled={!booked.length || !body.trim()} onClick={() => setGo(true)}>WhatsApp {some(booked.length, 'person', 'people')}</button>
    <button className={s.plain} onClick={() => done()}>Not now</button>
  </>
}

/* ─────────── Shell ─────────── */
export default function EditionsApp({ nav, openScreen, today = lagosToday(), start = ['', 'bookings'] }) {
  const { authed, checking } = useSignedIn()
  const [data, setData] = useState(() => recall('editions')), [more, setMore] = useState(() => recall('people')), people = more?.people || null, history = more?.history || []
  const [err, setErr] = useState(''), [said, setSaid] = useState('')
  const [id, setId] = useState(start[0]), [tab, setTab] = useState(start[1])

  async function run(action, body) {
    setErr('')
    try { const r = await call(action, body); setData(keep('editions', r)); return r }
    catch (e) { setErr(e.message); window.scrollTo(0, 0); return null }
  }
  async function runPeople(action, body) {
    setErr('')
    try { const r = await peopleCall(action, body); setMore(keep('people', r)); return r }
    catch (e) { setErr(e.message); window.scrollTo(0, 0); return null }
  }
  const say = m => { setErr(''); setSaid(m); window.scrollTo(0, 0) }
  useEffect(() => { if (authed) { run('overview'); peopleCall('overview').then(r => setMore(keep('people', r))).catch(e => setErr(e.message)) } }, [authed])
  const go = (to, t = 'bookings', message = '') => { setErr(''); setSaid(message); setId(to); setTab(t); window.scrollTo(0, 0) }

  if (checking) return null
  if (!authed) return <div className={h.page}><Login redirect="/host" /></div>
  const ed = id === 'new' ? BLANK : data?.editions.find(e => e.id === id)
  const past = data && people ? pastEvenings(people, history, data.editions, today) : [], old = id.startsWith('past-') && past.find(e => e.date === id.slice(5)), openPast = (date, m) => go(`past-${date}`, 'who', m)
  const coming = (data?.editions || []).filter(e => !over(e, today)).sort((a, b) => a.date.localeCompare(b.date))
  return <div className={h.page}><div className={h.col}>
    <HostNav at="editions" nav={nav} />
    {id && <button className={s.back} onClick={() => go('')}>← All editions</button>}
    {err && <p className={s.err} role="alert">{err}</p>}
    {said && <p className={s.ok} role="status">{said}</p>}
    {!data || !people ? !err && <p className={s.empty}>One moment</p>
      : id === 'past-new' ? <NewPast today={today} call={runPeople} open={openPast} />
      : old ? <PastEvening key={id} e={old} people={people} history={history} today={today} call={runPeople} nav={nav} open={openPast} close={m => go('', '', m)} say={say} />
      : !ed ? <>
        <h3 className={s.sec} style={{ marginTop: 0 }}>Coming up</h3>
        <ul className={s.list}>{coming.map(e => {
          const taken = data.bookings.filter(b => b.edition_id === e.id && b.status === 'reserved').length
          return <li key={e.id}><button className={s.row} onClick={() => go(e.id, ['draft', 'planned'].includes(e.status) ? 'details' : e.stage === 'done' ? 'after' : e.stage || e.date === today ? 'evening' : 'bookings')}>
            <span className={s.who}><span className={s.name}>{e.theme || longDate(e.date)}</span><span className={s.meta}>{e.theme ? longDate(e.date) : 'Theme not chosen yet'}</span></span>
            <span className={e.status === 'open' ? s.gold : s.meta}>{e.status === 'open' ? `${taken} of ${e.seats}` : LABEL[e.status]}</span></button></li>
        })}</ul>
        <button className={s.plain} style={{ marginTop: 12 }} onClick={() => go('new', 'details')}>Add an edition</button>
        <h3 className={s.sec}>So far</h3>
        <ul className={s.list}>{past.map(e => <li key={e.date}><button className={s.row} onClick={() => (e.ed ? go(e.ed.id, e.ed.stage === 'done' ? 'after' : 'details') : openPast(e.date))}>
          <span className={s.who}><span className={s.name}>{e.label}</span><span className={s.meta}>{yearDate(e.date)}</span></span>
          <span className={e.came ? s.gold : s.meta}>{e.came ? `${e.came} came` : 'Choose who came'}</span></button></li>)}</ul>
        <button className={s.plain} style={{ marginTop: 12 }} onClick={() => go('past-new')}>Add an earlier evening</button>
      </> : tab === 'tell' ? <Tell ed={ed} data={data} people={people} done={() => go(id)} />
      : <>
        <h2 className={s.h}>{ed.theme || (ed.date ? longDate(ed.date) : 'New edition')}</h2>
        {ed.date && <p className={s.lead}>{ed.theme ? longDate(ed.date) : 'Theme not chosen yet'}</p>}
        {id !== 'new' && <nav className={s.tabs}>{[['details', 'Details'], ['invitations', 'Invites'], ['bookings', 'Seats'], ['evening', 'Evening'], ['after', 'After']].map(([k, label]) => <button key={k} className={tab === k ? s.on : ''} aria-current={tab === k ? 'page' : undefined} onClick={() => go(id, k)}>{label}</button>)}</nav>}
        {tab === 'bookings' && <Bookings ed={ed} data={data} people={people} run={run} today={today} />}
        {tab === 'invitations' && <Invitations key={ed.id + ed.date} ed={ed} data={data} people={people} run={run} />}
        {tab === 'evening' && <Evening key={ed.id} ed={ed} data={data} people={people} run={run} openScreen={openScreen} done={() => go(id, 'after')} />}
        {tab === 'after' && <><After key={ed.id} ed={ed} data={data} people={people} run={run} />{ed.stage === 'done' && <button className={s.plain} style={{ marginTop: 20 }} onClick={() => openPast(ed.date)}>Correct who came</button>}</>}
        {tab === 'details' && <Details key={ed.id} ed={ed} run={run} saved={r => (r.moved ? go(id, 'tell', `Saved. ${some(r.moved, 'person has', 'people have')} already booked, so let them know the new date.`) : id === 'new' ? go('', '', 'Added.') : go(id, 'details', 'Saved.'))} />}
      </>}
  </div></div>
}
