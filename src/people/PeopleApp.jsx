// People: everyone on the list, from the waitlist to regulars, and the messages you send them.
import { useEffect, useState } from 'react'
import { Login, readPeople, readVcf, canPickContacts } from '../reg/HostReg.jsx'
import { Field, Sure, SendQueue, HostNav, some, goTo } from '../host/ui.jsx'
import { people as call } from './api.js'
import { editions as editionsCall } from '../editions/hostApi.js'
import { History, WhoBrought, Lives, asHow } from '../numbers/Numbers.jsx'
import { evenings } from '../numbers/count.js'
import { yearDate } from '../editions/Past.jsx'
import { lagosToday } from '../../supabase/functions/_shared/terms.ts'
import { useSignedIn, recall, keep } from '../host/session.js'
import { ready as ready_ } from '../library/messages.js'
import { first, prettyPhone, STATUS, AREAS, NAME, LINK, fill, shortDate, groups, record } from './lib.js'
import h from '../reg/Host.module.css'
import s from './People.module.css'

/* ─────────── Everyone ─────────── */
function List({ data, group, setGroup, open, openAdd, openCame, waiting }) {
  const [q, setQ] = useState('')
  const all = groups(data.people), g = all.find(x => x.key === (waiting ? 'waitlist' : group)) || all[0]
  const words = q.trim().toLowerCase()
  const rows = g.people.filter(p => !words || [p.name, prettyPhone(p.phone), p.phone, p.work, p.help, p.meet].join(' ').toLowerCase().includes(words))
  return <>
    {!waiting && <Field label="Show">
      <select className={s.input} value={g.key} onChange={e => setGroup(e.target.value)}>
        {all.map(x => <option key={x.key} value={x.key}>{x.label} ({x.people.length})</option>)}
      </select>
    </Field>}
    <div className={s.bar}>
      <input className={s.input} type="search" aria-label="Search by name, number or work" placeholder="Search by name or work" value={q} onChange={e => setQ(e.target.value)} />
      <button className={s.line} onClick={openAdd}>Add</button>
    </div>
    <ul className={s.list}>
      {rows.map(p => (
        <li key={p.id}><button className={s.row} onClick={() => open(p.id)}>
          <span className={s.who}><span className={s.name}>{p.name}</span><span className={s.meta}>{p.work || prettyPhone(p.phone)}</span></span>
          <span className={p.status === 'attended' ? s.gold : s.meta}>{waiting ? (p.asked_at ? 'Asked for a seat' : p.came_through ? `Through ${first(p.came_through)}` : '') : record(p)}</span>
        </button></li>
      ))}
    </ul>
    {!rows.length && <p className={s.empty}>{words ? 'No one matches that.' : waiting ? 'No one is waiting yet. Tap Add to bring in the people on your WhatsApp waitlist; anyone who asks for a seat on the site shows up here too.' : 'No one here yet.'}</p>}
    {!waiting && <button className={s.plain} style={{ marginTop: 12 }} onClick={openCame}>Choose who came to an evening</button>}
  </>
}

/* ─────────── Add people ─────────── */
function Add({ data, run, done, as }) {
  const [status, setStatus] = useState(as || 'waitlist'), [several, setSeveral] = useState(false)
  const [one, setOne] = useState({ name: '', phone: '', email: '' }), put = k => e => setOne({ ...one, [k]: e.target.value })
  const [at, setAt] = useState([]), [who, setWho] = useState(''), [area, setArea] = useState('')
  const [paste, setPaste] = useState(''), [found, setFound] = useState(null), [busy, setBusy] = useState(false)
  const typed = paste.trim() ? readPeople(paste).people : []
  const rows = several ? found || typed : one.name.trim() && one.phone.trim() ? [one] : []
  const past = evenings(data.people, data.history).filter(e => e.date <= lagosToday()), flip = d => setAt(at.includes(d) ? at.filter(x => x !== d) : [...at, d])

  async function pickFiles(e) {
    const files = [...(e.target.files || [])]; e.target.value = ''
    const out = []
    for (const f of files) { const t = await f.text(); out.push(...(/BEGIN:VCARD/i.test(t) ? readVcf(t) : readPeople(t)).people) }
    if (files.length) setFound(out)
  }
  async function pickContacts() {
    try {
      const picked = await navigator.contacts.select(['name', 'tel'], { multiple: true })
      if (picked.length) setFound(picked.map(c => ({ name: String(c.name?.[0] || '').trim(), phone: String(c.tel?.[0] || '').trim() })))
    } catch { /* closed the picker */ }
  }
  async function save() {
    setBusy(true)
    const came = status === 'attended' ? past.filter(e => at.includes(e.date)) : []
    const r = await run('add_people', { rows, status, evenings: came, ...(several ? {} : { ...asHow(who), area }) })
    setBusy(false)
    if (!r) return
    const { added, already, skipped, name } = r.result
    if (!several) return done(already ? `${name} is already on your list with that number${came.length ? '; their evenings have been added' : ''}.` : `${one.name.trim()} is on your list.`)
    done([`${some(added, 'person', 'people')} added`, already && `${already} already on your list${came.length ? ', with the evenings added' : ''}`, skipped && `${skipped} left out for want of a name or a proper number`].filter(Boolean).join('; ') + '.')
  }
  return <>
    <h2 className={s.h}>{several ? 'Add several people' : 'Add someone'}</h2>
    {!several && <>
      <Field label="Name"><input className={s.input} value={one.name} onChange={put('name')} /></Field>
      <Field label="Phone. Outside Nigeria, start with + and the country code"><input className={s.input} type="tel" value={one.phone} onChange={put('phone')} /></Field>
      <Field label="Email, if you have it"><input className={s.input} type="email" value={one.email} onChange={put('email')} /></Field></>}
    <Field label={several ? 'They are' : 'Where they stand'}>
      <select className={s.input} value={status} onChange={e => setStatus(e.target.value)}>
        <option value="waitlist">On the waitlist</option><option value="invited">Invited</option><option value="attended">{several ? 'People who have attended' : 'Has attended'}</option>
      </select>
    </Field>
    {several && (found ? <p className={s.note}>{some(found.length, 'person', 'people')} found.</p>
      : <Field label="Names and numbers, one per line"><textarea className={s.input} rows={6} placeholder="Ada Okoro, 08012345678" value={paste} onChange={e => setPaste(e.target.value)} /></Field>)}
    {several && <div className={s.actions}>
      {found ? <button className={s.line} onClick={() => setFound(null)}>Start again</button> : <>
        {canPickContacts && <button className={s.line} onClick={pickContacts}>From my contacts</button>}
        <label className={s.line}>From a file<input type="file" multiple accept=".csv,text/csv,.txt,.vcf,text/vcard,text/x-vcard" onChange={pickFiles} className={s.hidden} /></label>
      </>}
    </div>}
    {status === 'attended' && past.length > 0 && <><p className={s.label}>{several ? 'Evenings they all came to' : 'Evenings they came to'}</p>
      <div style={{ marginBottom: 24 }}>{past.map(e => <label key={e.date} className={s.pick}><input type="checkbox" checked={at.includes(e.date)} onChange={() => flip(e.date)} /><span className={s.who}><span>{e.label}</span><span className={s.meta}>{yearDate(e.date)}</span></span></label>)}</div></>}
    {!several && <><WhoBrought label="Who brought them" value={who} set={setWho} none="Not known yet" others={data.people} /><Lives label="Where they live" value={area} set={setArea} /></>}
    <button className={s.main} disabled={!rows.length || busy} onClick={save}>{busy ? 'Adding' : !rows.length ? 'Add' : several ? `Add ${some(rows.length, 'person', 'people')}` : `Add ${first(one.name)}`}</button>
    <button className={s.plain} onClick={() => { setSeveral(!several); window.scrollTo(0, 0) }}>{several ? 'Add one person instead' : 'Add several at once instead'}</button>
  </>
}

/* ─────────── One person ─────────── */
function Person({ p, data, run, write, close, oops }) {
  const [edit, setEdit] = useState(null)
  const up = k => e => setEdit({ ...edit, [k]: e.target.value })
  const sent = data.sends.filter(x => x.person_id === p.id), [past, setPast] = useState(false)
  if (past) return <><h2 className={s.h}>{p.name}</h2><History p={p} people={data.people} history={data.history || []} save={async x => { try { await editionsCall('history', x); await run('overview'); setPast(false) } catch (e) { oops(e.message) } }} /><button className={s.plain} onClick={() => setPast(false)}>Cancel</button></>

  if (edit) return <>
    <h2 className={s.h}>{p.name}</h2>
    <Field label="Name"><input className={s.input} value={edit.name} onChange={up('name')} /></Field>
    <Field label="Where they stand"><select className={s.input} value={edit.status} onChange={up('status')}>{Object.entries(STATUS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Field>
    <Field label="Phone"><input className={s.input} type="tel" value={edit.phone} onChange={up('phone')} /></Field>
    <Field label="Email"><input className={s.input} type="email" value={edit.email} onChange={up('email')} /></Field>
    <Field label="What they do, as others see it"><input className={s.input} maxLength={300} value={edit.work} onChange={up('work')} /></Field>
    {p.story && p.story !== edit.work && <><p className={s.label}>In their own words</p><div className={s.bubble} style={{ marginBottom: 20 }}>{p.story}</div></>}
    <Field label="People call them for"><input className={s.input} value={edit.help} onChange={up('help')} /></Field>
    <Field label="Would like to meet"><input className={s.input} value={edit.meet} onChange={up('meet')} /></Field>
    <Field label="Lives"><select className={s.input} value={edit.area} onChange={up('area')}><option value="">Not known</option>{AREAS.map(a => <option key={a}>{a}</option>)}</select></Field>
    {p.status !== 'attended' && <Field label="Came through"><input className={s.input} value={edit.came_through} onChange={up('came_through')} /></Field>}
    <Field label="Your own note"><textarea className={s.input} rows={3} value={edit.note} onChange={up('note')} /></Field>
    <Field label="Messages from us"><select className={s.input} value={edit.no_invites ? 'no' : 'yes'} onChange={e => setEdit({ ...edit, no_invites: e.target.value === 'no' })}><option value="yes">Happy to get them</option><option value="no">Asked us to stop</option></select></Field>
    <button className={s.main} onClick={async () => { if (await run('save_person', { person: edit })) setEdit(null) }}>Save</button>
    <button className={s.plain} onClick={() => setEdit(null)}>Cancel</button>
    <Sure className={s.danger} ask={`Remove ${p.name} from your list? Your notes and the messages you sent them go too.`} yes={`Remove ${first(p.name)}`}
      onYes={async () => { if (await run('remove_person', { id: p.id })) close(`${p.name} has been removed.`) }}>Remove from the list</Sure>
  </>

  const facts = [
    ['Phone', prettyPhone(p.phone)], ['Email', p.email],
    ['Came to', (p.attended || []).map(a => a.label).join(', ')], ['Came through', p.came_through],
    ['In their own words', p.story !== p.work && p.story], ['People call them for', p.help], ['Would like to meet', p.meet], ['Your own note', p.note],
  ].filter(f => f[1])
  return <>
    <h2 className={s.h}>{p.name}</h2>
    <p className={s.lead}>{[p.work, p.area, STATUS[p.status]].filter(Boolean).join(' · ')}</p>
    {p.no_invites ? <p className={s.note}>They asked us to stop writing to them.</p>
      : <button className={s.main} onClick={() => write(p)}>Write to {first(p.name)}</button>}
    {p.status === 'waitlist' && <button className={s.second} onClick={() => run('save_person', { person: { ...p, status: 'invited' } })}>Move to Invited</button>}
    <dl className={s.facts}>{facts.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
    {sent.length > 0 && <><h3 className={s.h3}>Sent to {first(p.name)}</h3>
      <ul className={s.list}>{sent.map(m => <li key={m.id} className={s.sent}><span className={s.meta}>{shortDate(m.sent_at)} · {m.channel === 'email' ? 'Email' : 'WhatsApp'}</span><span>{m.body}</span></li>)}</ul></>}
    <button className={s.second} style={{ marginTop: 20 }} onClick={() => setPast(true)}>{p.status === 'attended' ? 'Their evenings, and who brought them' : 'They came to an evening'}</button>
    <button className={s.plain} onClick={() => setEdit({ ...p, phone: prettyPhone(p.phone) })}>Edit details</button>
  </>
}

/* ─────────── Saved messages ─────────── */
function Saved({ data, open }) {
  const mine = new Set(data.messages.map(m => m.title.toLowerCase())), ready = ready_(data.me?.name || 'Nice2Meetya!').filter(m => !mine.has(m.title.toLowerCase()))
  const row = m => <li key={m.id || m.title}><button className={s.row} onClick={() => open(m)}><span className={s.who}><span className={s.name}>{m.title}</span><span className={`${s.meta} ${s.clip}`}>{m.body}</span></span></button></li>
  return <>
    <button className={s.main} onClick={() => open(null)}>Write a message</button>
    {data.messages.length > 0 && <><h3 className={s.sec}>Yours</h3><ul className={s.list}>{data.messages.map(row)}</ul></>}
    {ready.length > 0 && <><h3 className={s.sec}>Ready to use</h3><ul className={s.list}>{ready.map(row)}</ul></>}
  </>
}

/* ─────────── Write a message ─────────── */
function Compose({ data, message, person, run, close, reload }) {
  const all = groups(data.people)
  const [title, setTitle] = useState(message?.title || '')
  const [body, setBody] = useState(message?.body || (person ? `Hi ${NAME}, ` : ''))
  const [to, setTo] = useState(person ? 'one' : all.some(g => g.key === message?.to) ? message.to : message?.to?.startsWith('came-') ? 'came' : message?.to ? 'attended' : 'waitlist')
  const [by, setBy] = useState('whatsapp')
  const [again, setAgain] = useState('no')
  const [queue, setQueue] = useState(null) // the ids to go through, fixed when you start
  const [busy, setBusy] = useState('')
  const [result, setResult] = useState('')
  const [savedNow, setSavedNow] = useState(false)
  const change = set => e => { set(e.target.value); setSavedNow(false); setResult('') }

  const chosen = to === 'one' ? [data.people.find(p => p.id === person.id)].filter(Boolean) : (all.find(g => g.key === to) || all[0]).people
  const open = chosen.filter(p => !p.no_invites)
  const had = p => data.sends.some(x => x.person_id === p.id && (title.trim() ? x.title === title.trim() : x.body === fill(body, p)))
  const before = open.filter(had).length
  const fresh = again === 'yes' ? open : open.filter(p => !had(p))
  const ready = by === 'email' ? fresh.filter(p => p.email) : fresh
  const sample = ready[0] || open[0]
  const text = body.trim()

  // {first name} or {their link} goes in where the cursor is
  function add(what) {
    const el = document.getElementById('message-body'), i = el?.selectionStart ?? body.length, j = el?.selectionEnd ?? i
    setBody(body.slice(0, i) + what + body.slice(j)); setSavedNow(false)
    setTimeout(() => { el?.focus(); el?.setSelectionRange(i + what.length, i + what.length) }, 0)
  }
  async function keep() {
    if (await run('save_message', { id: message?.id, title, body: text })) setSavedNow(true)
  }
  async function email() {
    const ids = ready.map(p => p.id); let sent = 0, failed = 0
    try {
      for (let i = 0; i < ids.length; i += 10) {
        setBusy(`Sending, ${i} of ${ids.length} gone`)
        const r = await call('send_email', { subject: title.trim(), body: text, person_ids: ids.slice(i, i + 10) })
        sent += r.sent.length; failed += ids.slice(i, i + 10).length - r.sent.length
      }
      setResult(`Sent to ${some(sent, 'person', 'people')}.${failed ? ` ${failed} did not go; send again to try them.` : ''}`)
    } catch (e) { setResult(`${sent} went before this stopped: ${e.message} Send again to reach the rest.`) }
    setBusy(''); setAgain('no'); reload()
  }

  if (queue) return <SendQueue people={queue.map(id => data.people.find(p => p.id === id)).filter(Boolean)} words={p => fill(text, p)}
    sent={(p, words) => run('log_whatsapp', { person_id: p.id, title: title.trim(), body: words })}
    done={all => { setQueue(null); setAgain('no'); setResult(all ? "That's everyone." : 'Stopped. You can carry on from where you left off.') }} />

  const who = ready.length === 1 ? first(ready[0].name) : `${ready.length} people`
  const missing = by === 'email' ? fresh.length - ready.length : 0
  return <>
    <Field label="Who gets it">
      <select className={s.input} value={to} onChange={change(setTo)}>
        {person && <option value="one">{person.name}</option>}
        {all.map(g => <option key={g.key} value={g.key}>{g.label} ({g.people.length})</option>)}
      </select>
    </Field>
    <Field label="Send by">
      <select className={s.input} value={by} onChange={change(setBy)}><option value="whatsapp">WhatsApp</option><option value="email">Email</option></select>
    </Field>
    <Field label={by === 'email' ? 'Subject' : 'Name this message, so you can find it again'}><input className={s.input} value={title} maxLength={80} onChange={change(setTitle)} /></Field>
    <Field label="Your message"><textarea id="message-body" className={s.input} rows={8} value={body} onChange={change(setBody)} /></Field>
    <div className={s.actions}><button className={s.line} onClick={() => add(NAME)}>Add first name</button><button className={s.line} onClick={() => add(LINK)}>Add their link</button></div>
    {text && sample && <><p className={s.label}>How {first(sample.name)} will see it</p><div className={s.bubble}>{fill(text, sample)}</div></>}
    {before > 0 && <Field label={`${before} of them already had this`}>
      <select className={s.input} value={again} onChange={e => setAgain(e.target.value)}><option value="no">Leave them out</option><option value="yes">Send it to them again</option></select>
    </Field>}
    {missing > 0 && <p className={s.note}>{some(missing, 'person has', 'people have')} no email with us, so they won't get this.</p>}
    {result && <p className={s.ok} role="status">{result}</p>}
    {by === 'email'
      ? <Sure className={s.main} disabled={!text || !ready.length || !!busy || !title.trim()} ask={`This goes to ${some(ready.length, 'person', 'people')} straight away.`} yes="Send it" onYes={email}>
          {busy || (ready.length ? `Email ${who}` : 'No one left to send to')}</Sure>
      : <button className={s.main} disabled={!text || !ready.length} onClick={() => { setQueue(ready.map(p => p.id)); setResult('') }}>
          {ready.length ? `WhatsApp ${who}` : 'No one left to send to'}</button>}
    <button className={s.plain} disabled={!text || !title.trim() || savedNow} onClick={keep}>{savedNow ? 'Saved' : 'Save for next time'}</button>
    {message?.id && <Sure className={s.danger} ask={`Delete "${message.title}"?`} yes="Delete it" onYes={async () => { if (await run('remove_message', { id: message.id })) close('Deleted.') }}>Delete this message</Sure>}
  </>
}

/* ─────────── Shell ─────────── */
export default function PeopleApp({ nav, start }) {
  const { authed, checking } = useSignedIn()
  const [data, setData] = useState(() => recall('people'))
  const [err, setErr] = useState('')
  const [said, setSaid] = useState('')
  const [group, setGroup] = useState('all')
  const [view, setView] = useState(() => (start?.[0] === 'write' ? { name: 'compose', message: { to: start[1] } } : { name: 'list' }))

  // Every change goes through here: the fresh list comes back, or the reason it didn't work
  async function run(action, body) {
    setErr('')
    try { const r = await call(action, body); setData(keep('people', r)); return r }
    catch (e) { setErr(e.message); if (typeof window.scrollTo === 'function') window.scrollTo(0, 0); return null }
  }
  useEffect(() => { if (authed) run('overview') }, [authed])
  const go = (v, message = '') => { setErr(''); setSaid(message); setView(v); window.scrollTo(0, 0) }

  if (checking) return null
  if (!authed) return <div className={h.page}><Login redirect="/host" /></div>

  const person = view.id && data?.people.find(p => p.id === view.id)
  const top = ['list', 'waitlist', 'saved'].includes(view.name)
  const back = view.back || { name: view.name === 'compose' ? 'saved' : view.as ? 'waitlist' : 'list' }
  return (
    <div className={h.page}><div className={h.col}>
      <HostNav at="people" nav={nav} />
      {!top && <button className={s.back} onClick={() => go(back)}>← {back.name === 'saved' ? 'Messages' : back.name === 'person' ? 'Back' : back.name === 'waitlist' ? 'Waitlist' : 'Everyone'}</button>}
      {top && <nav className={s.tabs}>
        {[['list', 'Everyone'], ['waitlist', 'Waitlist'], ['saved', 'Messages']].map(([k, label]) => <button key={k} className={view.name === k ? s.on : ''} aria-current={view.name === k ? 'page' : undefined} onClick={() => go({ name: k })}>{label}</button>)}
      </nav>}
      {err && <p className={s.err} role="alert">{err}</p>}
      {said && <p className={s.ok} role="status">{said}</p>}
      {!data ? !err && <p className={s.empty}>One moment</p> : <>
        {view.name === 'list' && <List data={data} group={group} setGroup={setGroup} open={id => go({ name: 'person', id })} openAdd={() => go({ name: 'add', as: 'attended' , back: { name: 'list' } })} openCame={() => goTo(nav, 'editions')} />}
        {view.name === 'waitlist' && <List key="w" waiting data={data} open={id => go({ name: 'person', id, as: 1 })} openAdd={() => go({ name: 'add', as: 'waitlist', back: { name: 'waitlist' } })} />}
        {view.name === 'add' && <Add data={data} run={run} as={view.as} done={m => go(view.back, m)} />}
        {view.name === 'person' && person && <Person key={person.id} p={person} data={data} run={run} oops={setErr} close={m => go({ name: 'list' }, m)} write={p => go({ name: 'compose', person: p, back: view })} />}
        {view.name === 'saved' && <Saved data={data} open={m => go({ name: 'compose', message: m })} />}
        {view.name === 'compose' && <Compose data={data} message={view.message} person={view.person} run={run} reload={() => run('overview')} close={m => go({ name: 'saved' }, m)} />}
      </>}
    </div></div>
  )
}
