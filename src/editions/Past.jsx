// The evenings there have already been, and who came to each
import { useState } from 'react'
import { Field, Sure, some, goTo } from '../host/ui.jsx'
import { evenings } from '../numbers/count.js'
import { longDate, addDays } from '../../supabase/functions/_shared/terms.ts'
import s from '../people/People.module.css'

export const over = (ed, today) => ed.stage === 'done' || (ed.date < today && !ed.stage)
export const wasAt = (p, date) => (p.attended || []).some(a => String(a.date) === date)
export const yearDate = d => new Date(d + 'T00:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })

/** Every evening so far, the first one first. One that ran on the site points to its edition. */
export function pastEvenings(people, history, editions, today) {
  const out = new Map(evenings(people, history).filter(e => e.date <= today).map(e => [e.date, e]))
  for (const ed of editions) if (over(ed, today)) out.set(ed.date, { label: ed.theme || longDate(ed.date), ...out.get(ed.date), date: ed.date, ed })
  return [...out.values()].map(e => ({ ...e, came: people.filter(p => wasAt(p, e.date)).length })).sort((a, b) => a.date.localeCompare(b.date))
}

function NameAndDate({ e, today, save, children }) {
  const [label, setLabel] = useState(e?.label || ''), [date, setDate] = useState(e?.date || '')
  return <>
    <Field label="What was it called?"><input className={s.input} maxLength={60} value={label} onChange={x => setLabel(x.target.value)} /></Field>
    <Field label="When was it?"><input className={s.input} type="date" max={addDays(today, -1)} value={date} onChange={x => setDate(x.target.value)} /></Field>
    <button className={s.main} disabled={!label.trim() || !date} onClick={() => save({ was: e?.date, label: label.trim(), date })}>{e ? 'Save' : 'Add it'}</button>
    {children}
  </>
}

export const NewPast = ({ today, call, open }) => <>
  <h2 className={s.h}>An earlier evening</h2>
  <NameAndDate today={today} save={async x => { const r = await call('past_save', x); if (r) open(r.result.date, 'Added. Now choose who came.') }} />
</>

export function PastEvening({ e, people, history, today, call, nav, open, close, say }) {
  const listed = new Set(history.find(x => x.date === e.date)?.listed || []), at = id => people.find(p => p.id === id)
  const [picked, setPicked] = useState(() => new Set(people.filter(p => wasAt(p, e.date)).map(p => p.id)))
  // Those who came, then the guest list, then everyone else. The order holds still while you tick.
  const [order, setOrder] = useState(() => [...people].sort((a, b) => a.name.localeCompare(b.name)).map(p => [wasAt(p, e.date) ? 0 : listed.has(p.id) ? 1 : 2, p.id]).sort((a, b) => a[0] - b[0]).map(x => x[1]))
  const [q, setQ] = useState(''), [view, setView] = useState(''), [name, setName] = useState(''), [phone, setPhone] = useState(''), [busy, setBusy] = useState(false)
  const now = people.filter(p => wasAt(p, e.date)).map(p => p.id), add = [...picked].filter(id => !now.includes(id)), drop = now.filter(id => !picked.has(id)), changed = add.length + drop.length
  const rows = order.map(at).filter(p => p && p.name.toLowerCase().includes(q.trim().toLowerCase())), hinted = order.filter(id => listed.has(id) && !picked.has(id))
  const tick = (ids, on) => { const n = new Set(picked); ids.forEach(id => (on ? n.add(id) : n.delete(id))); setPicked(n) }
  const ask = async (action, body) => { setBusy(true); const r = await call(action, body); setBusy(false); return r }

  if (view === 'edit') return <>
    <h2 className={s.h}>{e.label}</h2>
    <NameAndDate e={e} today={today} save={async x => { const r = await ask('past_save', x); if (r) open(r.result.date, 'Saved.') }}>
      <button className={s.plain} onClick={() => setView('')}>Cancel</button>
      <Sure className={s.danger} ask={now.length ? `Remove ${e.label}? ${some(now.length, 'person', 'people')} will no longer show as having come to it. They stay on your list.` : `Remove ${e.label}?`} yes="Remove it" onYes={async () => { if (await ask('past_drop', { date: e.date })) close('Removed.') }}>Remove this evening</Sure>
    </NameAndDate>
  </>

  if (view === 'add') return <>
    <h2 className={s.h}>Someone new</h2>
    <Field label="Name"><input className={s.input} value={name} onChange={x => setName(x.target.value)} /></Field>
    <Field label="Phone"><input className={s.input} type="tel" value={phone} onChange={x => setPhone(x.target.value)} /></Field>
    <button className={s.main} disabled={busy || !name.trim() || !phone.trim()} onClick={async () => {
      const r = await ask('add_people', { rows: [{ name, phone }], status: 'attended', evenings: [{ label: e.label, date: e.date }] })
      if (!r) return
      const id = r.result.ids[0]; setOrder([id, ...order.filter(x => x !== id)]); tick([id], true); setQ(''); setName(''); setPhone(''); setView('')
      say(r.result.already ? `That number belongs to ${r.result.name}, who is already on your list. They're now marked for ${e.label}.` : `${name.trim()} is on your list and marked for ${e.label}.`)
    }}>Add them</button>
    <button className={s.plain} onClick={() => setView('')}>Cancel</button>
  </>

  return <>
    <h2 className={s.h}>{e.label}</h2>
    <p className={s.lead}>{yearDate(e.date)}</p>
    <p className={s.count}><span className={s.big}>{picked.size}</span> came</p>
    {now.length > 0 && !changed && <button className={s.second} onClick={() => goTo(nav, 'people', 'write', `came-${e.date}`)}>Write to those who came</button>}
    {hinted.length > 1 && <button className={s.second} onClick={() => tick(hinted, true)}>Tick the {hinted.length} on the guest list</button>}
    <input className={s.input} style={{ marginTop: 12 }} type="search" aria-label="Search by name" placeholder="Search by name" value={q} onChange={x => setQ(x.target.value)} />
    <div style={{ marginTop: 8 }}>{rows.map(p => <label key={p.id} className={s.pick}><input type="checkbox" checked={picked.has(p.id)} onChange={() => tick([p.id], !picked.has(p.id))} /><span className={s.who}><span>{p.name}</span>{listed.has(p.id) && !wasAt(p, e.date) && <span className={s.meta}>On the guest list</span>}</span></label>)}</div>
    {!rows.length && <p className={s.empty}>No one matches that.</p>}
    <button className={s.plain} style={{ marginTop: 12 }} onClick={() => { setName(rows.length ? '' : q.trim()); setView('add') }}>Add someone who isn't here</button>
    {!e.ed && <button className={s.plain} onClick={() => setView('edit')}>Change its name or date</button>}
    {changed > 0 && <div className={s.stay}><button className={s.main} disabled={busy} onClick={async () => { if (await ask('came', { label: e.label, date: e.date, add, drop })) say(`Saved. ${some(picked.size, 'person', 'people')} came to ${e.label}.`) }}>{busy ? 'Saving' : `Save, ${some(picked.size, 'person', 'people')}`}</button></div>}
  </>
}
