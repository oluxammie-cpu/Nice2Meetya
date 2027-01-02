// The numbers worth acting on, and the quick way to fill in the past they depend on
import { useState } from 'react'
import { Field, some, openWhatsApp, goTo } from '../host/ui.jsx'
import { Part } from '../editions/Prepare.jsx'
import { first, AREAS } from '../people/lib.js'
import { naira, lagosToday } from '../../supabase/functions/_shared/terms.ts'
import { evenings, cameTo, toFill, bringer, ambassadors, returning, eachEvening, drifting, lastOf } from './count.js'
import s from '../people/People.module.css'

const when = d => new Date(d + 'T00:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })
const HOW = [['us', 'We invited them ourselves'], ['asked', 'They asked for a seat'], ['unknown', "I don't remember"]]

export const WhoBrought = ({ label, value, set, others, none }) => <Field label={label}><select className={s.input} value={value} onChange={e => set(e.target.value)}><option value="" disabled={!none}>{none || 'Choose one'}</option>{HOW.map(([k, x]) => <option key={k} value={k}>{x}</option>)}<optgroup label="Someone on your list">{others.map(x => <option key={x.id} value={x.id}>{x.name}</option>)}</optgroup></select></Field>
export const Lives = ({ label, value, set }) => <Field label={label}><select className={s.input} value={value} onChange={e => set(e.target.value)}><option value="">Not known</option>{AREAS.map(a => <option key={a}>{a}</option>)}</select></Field>
export const asHow = who => (HOW.some(([k]) => k === who) ? { how: who, brought_by: null } : who ? { how: 'person', brought_by: who } : {})

// One person's evenings and who brought them. Used here one after another, and on their own page.
export function History({ p, people, history, passes, save, label = 'Save', skip }) {
  const all = evenings(people, history), by = bringer(p, passes)
  const [on, setOn] = useState(all.filter(e => cameTo(p, e)).map(e => e.label + e.date)), [who, setWho] = useState(p.came_how && p.came_how !== 'person' ? p.came_how : by || '')
  const flip = k => setOn(on.includes(k) ? on.filter(x => x !== k) : [...on, k]), listed = e => history.find(x => x.label === e.label && x.date === e.date)?.listed?.includes(p.id)
  const others = people.filter(x => x.id !== p.id).sort((a, b) => a.name.localeCompare(b.name)), [area, setArea] = useState(p.area || '')
  return <>
    <h3 className={s.h3}>Which evenings did {first(p.name)} come to?</h3>
    <div style={{ marginBottom: 26 }}>{all.map(e => { const k = e.label + e.date; return <label key={k} className={s.pick}><input type="checkbox" checked={on.includes(k)} onChange={() => flip(k)} /><span className={s.who}><span>{e.label}</span><span className={s.meta}>{when(e.date)}{listed(e) && !on.includes(k) ? ', on the guest list' : ''}</span></span></label> })}</div>
    <WhoBrought label={`Who brought ${first(p.name)} the first time?`} value={who} set={setWho} others={others} />
    <Lives label={`Where does ${first(p.name)} live now?`} value={area} set={setArea} />
    <button className={s.main} disabled={!who} onClick={() => save({ id: p.id, evenings: all.filter(e => on.includes(e.label + e.date)), ...asHow(who), area })}>{label}</button>
    {skip && <button className={s.plain} onClick={skip}>Skip {first(p.name)} for now</button>}
  </>
}

function FillIn({ people, history, passes, save, close }) {
  const [list] = useState(() => toFill(people).map(p => p.id)), [at, setAt] = useState(0), p = people.find(x => x.id === list[at])
  const next = () => { setAt(at + 1); window.scrollTo(0, 0) }
  return <>
    <button className={s.back} onClick={close}>← Numbers</button>
    {!p ? <><p className={s.ok}>{toFill(people).length ? `That's the end of the list. ${some(toFill(people).length, 'person', 'people')} you skipped will still be here.` : "That's everyone. Your numbers are complete."}</p><button className={s.main} onClick={close}>See the numbers</button></>
      : <><p className={s.lead}>{at + 1} of {list.length}</p><h2 className={s.h}>{p.name}</h2><History key={p.id} p={p} people={people} history={history} passes={passes} label="Save and go to the next" skip={next} save={x => { save(x); next() }} /></>}
  </>
}

function Food({ ed, run }) {
  const [v, setV] = useState(ed.food_kobo ? String(ed.food_kobo / 100) : ''), was = ed.food_kobo ? String(ed.food_kobo / 100) : ''
  return <><Field label="What dinner cost, in naira"><input className={s.input} inputMode="numeric" value={v && Number(v).toLocaleString('en-NG')} onChange={e => setV(e.target.value.replace(/\D/g, '').slice(0, 9))} /></Field>{v !== was && <button className={s.second} style={{ marginBottom: 14 }} onClick={() => run('food_cost', { edition_id: ed.id, naira: v || 0 })}>Save</button>}</>
}

export function Numbers({ data, people, more, run, saveHistory, nav }) {
  const [filling, setFilling] = useState(false), history = more.history || []
  if (filling) return <FillIn people={people} history={history} passes={data.passes} save={saveHistory} close={() => { setFilling(false); window.scrollTo(0, 0) }} />
  const left = toFill(people).length, all = evenings(people, history), amb = ambassadors(people, data.passes, more.host_ids), ret = returning(people, all), away = drifting(people, lagosToday())
  return <>
    {left > 0 && <><p className={s.note}>{some(left, 'member still needs', 'members still need')} their evenings and who brought them. These numbers are incomplete until that's done.</p><button className={s.main} style={{ marginBottom: 6 }} onClick={() => setFilling(true)}>Fill them in</button></>}
    <h3 className={s.sec}>Ambassadors</h3>
    {!amb.length && <p className={s.empty}>No one yet.</p>}
    {amb.map(a => <Part key={a.person.id} title={a.person.name} state={`Brought ${a.brought.length}${a.back ? `, ${a.back} came back` : ''}`}>{a.brought.map(p => <p key={p.id} className={s.note} style={{ marginBottom: 10 }}>{p.name}{(p.attended || []).length > 1 ? `, ${p.attended.length} evenings` : ''}</p>)}</Part>)}
    <h3 className={s.sec}>Coming back</h3>
    {ret.of ? <p className={s.count}><span className={s.big}>{ret.back}</span> of {ret.of} newcomers have come again</p> : <p className={s.empty}>Nothing to count yet.</p>}
    <h3 className={s.sec}>Each evening</h3>
    {eachEvening(people, all, data).map(e => <Part key={e.label + e.date} title={e.label} state={e.came ? `${e.came} came, ${e.fresh} new` : 'Not filled in'}>
      <p className={s.note}>{when(e.date)}</p>
      <button className={s.second} style={{ marginBottom: 14 }} onClick={() => goTo(nav, 'editions', `past-${e.date}`, 'who')}>{e.came ? 'See who came' : 'Choose who came'}</button>
      {e.site && <><dl className={s.facts} style={{ marginTop: 0 }}><div><dt>Invited, reserved, came</dt><dd>{e.site.invited}, {e.site.reserved}, {e.came}</dd></div><div><dt>Money in</dt><dd>{naira(e.site.money)}</dd></div>{e.site.food > 0 && <div><dt>Left after dinner</dt><dd>{e.site.money < e.site.food ? '-' : ''}{naira(Math.abs(e.site.money - e.site.food))}</dd></div>}</dl><Food key={e.site.food} ed={e.ed} run={run} /></>}
    </Part>)}
    {away.length > 0 && <><h3 className={s.sec}>Not seen in a year</h3><ul className={s.list}>{away.map(p => <li key={p.id} className={s.task}><span className={`${s.row} ${s.who}`}><span className={s.name}>{p.name}</span><span className={s.meta}>{some(p.attended.length, 'evening')}, last in {new Date(lastOf(p) + 'T00:00:00Z').toLocaleDateString('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' })}</span></span><button className={s.line} onClick={() => openWhatsApp(`Hi ${first(p.name)}, `, p.phone)}>Write</button></li>)}</ul></>}
  </>
}
