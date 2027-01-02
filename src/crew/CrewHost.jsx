// The crew, from the host's side: who they are, and how they're getting on tonight
import { useState } from 'react'
import { Field, Sure, openWhatsApp } from '../host/ui.jsx'
import { first, prettyPhone } from '../people/lib.js'
import { myName } from '../host/session.js'
import { Part } from '../editions/Prepare.jsx'
import { PARTS } from '../../supabase/functions/_shared/parts.ts'
import { JOBS, MOST, tasksFor } from '../../supabase/functions/_shared/jobs.ts'
import s from '../people/People.module.css'

const link = c => `${window.location.origin}/crew/${c.token}`
const hello = c => `Hi ${first(c.name)}, thank you for helping out at our next evening. This is your own page; it shows you what to do and when: ${link(c)}\n\nWhen you get there, open it and tap "I'm here".\n\n${myName()}`

function Form({ c = {}, run, done }) {
  const [f, setF] = useState({ name: c.name || '', phone: prettyPhone(c.phone), job: c.job || '' }), up = k => e => setF({ ...f, [k]: e.target.value })
  return <>
    <Field label="Name"><input className={s.input} value={f.name} onChange={up('name')} /></Field>
    <Field label="WhatsApp number"><input className={s.input} type="tel" value={f.phone} onChange={up('phone')} /></Field>
    <Field label="What they'll do"><select className={s.input} value={f.job} onChange={up('job')}><option value="" disabled>Choose one</option>{Object.entries(JOBS).map(([k, x]) => <option key={k} value={k}>{x}</option>)}</select></Field>
    <button className={s.main} disabled={!f.name.trim() || !f.phone.trim() || !f.job} onClick={async () => { if (await run('crew_save', { id: c.id, ...f })) done() }}>Save</button>
    <button className={s.plain} onClick={done}>Cancel</button>
  </>
}

function Member({ c, run }) {
  const [edit, setEdit] = useState(false)
  return <Part title={c.name} state={JOBS[c.job]}>{edit ? <Form c={c} run={run} done={() => setEdit(false)} /> : <>
    <button className={s.main} onClick={() => openWhatsApp(hello(c), c.phone)}>Send {first(c.name)} their link</button>
    <button className={s.plain} onClick={() => setEdit(true)}>Change their details</button>
    <Sure className={s.danger} ask={`Remove ${c.name}? Their link will stop working.`} yes="Remove" onYes={() => run('crew_drop', { id: c.id })}>Remove {first(c.name)}</Sure>
  </>}</Part>
}

const ROLES = [['host', 'The host'], ['arrivals', JOBS.arrivals], ['games', JOBS.games], ['photos', JOBS.photos]], STAGES = [['', 'Before the doors open'], ...Object.entries(PARTS).map(([k, x]) => [k, x[0]]), ['done', 'After everyone leaves']]
export function CrewList({ data, run }) {
  const crew = [...(data.crew || [])].sort((a, b) => a.name.localeCompare(b.name)), [adding, setAdding] = useState(false)
  return <>
    {!crew.length && !adding && <p className={s.note}>Add the two or three people helping you on the night. Each gets a page that shows what to do as the evening moves along.</p>}
    {crew.map(c => <Member key={c.id} c={c} run={run} />)}
    {adding ? <div style={{ marginTop: 20 }}><Form run={run} done={() => setAdding(false)} /></div>
      : crew.length < MOST && <button className={crew.length ? s.second : s.main} style={{ marginTop: 20 }} onClick={() => setAdding(true)}>Add someone</button>}
    <h3 className={s.sec}>Who does what</h3>
    {ROLES.map(([k, name]) => <Part key={k} title={name} state="See it"><dl className={s.facts} style={{ marginTop: 0 }}>{STAGES.map(([st, label]) => [label, tasksFor(k, st)]).filter(x => x[1].length).map(([label, ts]) => <div key={label}><dt>{label}</dt><dd>{ts.map(t => t.text).join('\n')}</dd></div>)}</dl></Part>)}
  </>
}

const Ticks = ({ list, done, tick }) => list.map(t => <label key={t.key} className={s.pick}><input type="checkbox" checked={done.includes(t.key)} onChange={e => tick(t.key, e.target.checked)} /><span className={done.includes(t.key) ? s.done : ''}>{t.text}</span></label>)

// On the evening page: the host's own list for this moment, then the crew's
export function Duties({ ed, data, act }) {
  const mine = tasksFor('host', ed.stage), crew = data.crew || [], log = c => (data.crew_log || []).find(l => l.edition_id === ed.id && l.crew_id === c.id) || { done: [] }
  const all = crew.map(c => ({ c, l: log(c), ts: tasksFor(c.job, ed.stage) })), here = all.filter(x => x.l.here_at).length, left = all.reduce((n, x) => n + x.ts.filter(t => !x.l.done.includes(t.key)).length, 0)
  return <div style={{ marginBottom: 22 }}>
    <Ticks list={mine} done={ed.host_done || []} tick={(key, done) => act('crew_tick', { key, done })} />
    {crew.length > 0 && <Part title="Your crew" state={here < crew.length && ed.stage !== 'done' ? `${here} of ${crew.length} here` : left ? `${left} to do` : 'All done'}>
      {all.map(({ c, l, ts }) => <section key={c.id} className={s.table}><h3>{c.name}</h3>
        {!l.here_at && ed.stage !== 'done' && <button className={s.line} style={{ margin: '4px 0 6px' }} onClick={() => act('crew_here', { crew_id: c.id, here: true })}>{first(c.name)} is here</button>}
        {ts.length ? <Ticks list={ts} done={l.done} tick={(key, done) => act('crew_tick', { crew_id: c.id, key, done })} /> : <p className={s.meta}>Nothing to do right now</p>}
      </section>)}</Part>}
  </div>
}
