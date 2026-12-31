// Getting an evening ready: its style, its theme, its running order and what goes in each part
import { useState } from 'react'
import { Field, some } from '../host/ui.jsx'
import { PARTS, STYLES } from '../../supabase/functions/_shared/parts.ts'
import { THEMES, KINDS, SPIES, REUNION, kitFor } from '../library/themes.js'
import { MOMENTS_2026 } from '../library/moments.js'
import s from '../people/People.module.css'

const LINKS = [['playlist', 'Playlist'], ['afterroom', 'After-room on WhatsApp']]
const toLines = pairs => (pairs || []).map(p => p.join(' / ')).join('\n')
const toPairs = v => v.split('\n').map(l => l.split('/').map(x => x.trim())).filter(p => p.length === 2 && p[0] && p[1])
export const Part = ({ title, state, children }) => <details className={s.part}><summary className={s.row}><span className={s.name}>{title}</span><span className={state ? s.gold : s.meta}>{state || 'To add'}</span></summary><div className={s.open}>{children}</div></details>

function Moment({ m, put, drop }) {
  const up = k => e => put({ ...m, [k]: e.target.value })
  return <details className={s.part}><summary className={s.row}><span>{m.h || 'A new moment'}</span><span className={s.meta}>{{ talk: 'Talk', side: 'Pick a side', guess: 'Guess' }[m.kind]}</span></summary><div className={s.open}>
    <Field label="Headline"><input className={s.input} maxLength={160} value={m.h} onChange={up('h')} /></Field>
    <Field label="People will"><select className={s.input} value={m.kind} onChange={up('kind')}><option value="talk">Talk about it</option><option value="side">Pick a side</option><option value="guess">Guess a number, then talk</option></select></Field>
    {m.kind === 'guess' && <><Field label="What they guess"><input className={s.input} value={m.ask || ''} onChange={up('ask')} /></Field><div className={s.two}><Field label="The answer, as a number"><input className={s.input} inputMode="decimal" value={m.answer || ''} onChange={up('answer')} /></Field><Field label="As you'd say it"><input className={s.input} value={m.show || ''} onChange={up('show')} /></Field></div></>}
    {m.kind === 'side' && <div className={s.two}><Field label="One side"><input className={s.input} value={m.a || ''} onChange={up('a')} /></Field><Field label="The other"><input className={s.input} value={m.b || ''} onChange={up('b')} /></Field></div>}
    <Field label="Question"><textarea className={s.input} rows={3} value={m.q} onChange={up('q')} /></Field>
    <Field label="Background, for you only"><textarea className={s.input} rows={3} value={m.note || ''} onChange={up('note')} /></Field>
    <button className={s.plain} onClick={drop}>Remove this moment</button></div></details>
}

export function Prepare({ ed, act, last, said = [] }) {
  const start = k => ({ first: '', second: '', word: '', story: '', toast: '', promise: '', ...k, pairs: toLines(k.pairs), spies: k.spies || [], moments: k.moments || [], notes: k.notes || {} })
  const [f, setF] = useState(start(ed.kit || {})), [run, setRun] = useState(ed.run), [topics, setTopics] = useState([0, 1, 2, 3].map(i => ed.table_topics[i] || ''))
  const [from, setFrom] = useState(THEMES.some(t => t.word === ed.theme) ? ed.theme : ''), [links, setLinks] = useState(Object.keys(ed.links || {}).length ? ed.links : last), [saved, setSaved] = useState(true)
  const put = patch => { setF(x => ({ ...x, ...patch })); setSaved(false) }, order = r => { setRun(r); setSaved(false) }
  const theme = THEMES.find(t => t.word === from), pairs = toPairs(f.pairs), named = topics.filter(t => t.trim()), has = k => run.includes(k)
  const style = Object.keys(STYLES).find(k => STYLES[k].run.join() === run.join()) || 'own'
  const spy = (i, patch) => put({ spies: f.spies.map((m, j) => (j === i ? { ...m, ...patch } : m)) }), up = k => e => put({ [k]: e.target.value })
  const swap = (i, by) => { const r = [...run]; [r[i], r[i + by]] = [r[i + by], r[i]]; order(r) }
  const pickStyle = k => {
    order(STYLES[k].run)
    put(k === 'reunion' ? { ...Object.fromEntries(Object.entries(REUNION).map(([x, v]) => [x, f[x] || v])), spies: f.spies.length ? f.spies : SPIES } : { word: f.word || (k === 'table' ? 'How did you arrive tonight, in one word?' : ''), toast: f.toast || (k === 'table' ? 'To someone at this table' : '') })
  }
  const Take = ({ k }) => theme && <Field label={`Or take one from ${theme.word}`}><select className={s.input} value="" onChange={up(k)}><option value="" disabled>Choose a question</option>{Object.entries(KINDS).map(([g, label]) => <optgroup key={g} label={label}>{theme.prompts[g].map(q => <option key={q}>{q}</option>)}</optgroup>)}</select></Field>
  const One = ({ k, title, label }) => Part({ title, state: f[k] && 'Ready', children: <Field label={label}><textarea className={s.input} rows={3} maxLength={k === 'story' ? 300 : 120} value={f[k]} onChange={up(k)} /></Field> })
  const save = async () => { if (await act('kit', { kit: { ...f, pairs } }) && await act('run', { run }) && await act('table_topics', { topics }) && await act('links', { links })) setSaved(true) }
  const missing = Object.keys(PARTS).filter(k => !has(k))
  return <>
    <Field label="Style of evening"><select className={s.input} value={style} onChange={e => pickStyle(e.target.value)}>{Object.entries(STYLES).map(([k, x]) => <option key={k} value={k}>{x.name}</option>)}{style === 'own' && <option value="own">Your own order</option>}</select></Field>
    <Field label="Start from one of your themes"><select className={s.input} value={from} onChange={e => { setFrom(e.target.value); put(start({ ...f, ...kitFor(e.target.value) })) }}><option value="" disabled>Choose a theme</option>{THEMES.map(t => <option key={t.word} value={t.word}>{t.word}{t.word === 'Enough' ? ' (June 2026)' : ''}</option>)}</select></Field>
    <Part title="Running order" state={some(run.length, 'part')}>
      {run.map((k, i) => { const fixed = i === 0 || i === run.length - 1, name = PARTS[k][0]; return <div key={k} className={s.order}><span>{name}</span>{!fixed && <><button aria-label={`Move ${name} earlier`} disabled={i === 1} onClick={() => swap(i, -1)}>↑</button><button aria-label={`Move ${name} later`} disabled={i === run.length - 2} onClick={() => swap(i, 1)}>↓</button><button aria-label={`Take out ${name}`} onClick={() => order(run.filter(x => x !== k))}>×</button></>}</div> })}
      {missing.length > 0 && <div style={{ marginTop: 18 }}><Field label="Add a part"><select className={s.input} value="" onChange={e => order([...run.slice(0, -1), e.target.value, 'closing'])}><option value="" disabled>Choose one</option>{missing.map(k => <option key={k} value={k}>{PARTS[k][0]}</option>)}</select></Field></div>}
    </Part>
    {has('word') && One({ k: 'word', title: 'One word each', label: 'What you ask' })}
    {has('moments') && <Part title="The year in moments" state={f.moments.length > 0 && some(f.moments.length, 'moment')}>
      {f.moments.map((m, i) => <Moment key={i} m={m} put={x => put({ moments: f.moments.map((y, j) => (j === i ? x : y)) })} drop={() => put({ moments: f.moments.filter((_, j) => j !== i) })} />)}
      <button className={s.second} style={{ margin: '14px 0 10px' }} onClick={() => put({ moments: [...f.moments, { kind: 'talk', h: '', q: '', note: '' }] })}>Add a moment</button>
      {!f.moments.length && <button className={s.plain} onClick={() => put({ moments: MOMENTS_2026 })}>Start from the 2026 set</button>}</Part>}
    {(has('tables') || has('topics')) && <Part title="Table questions" state={f.first && 'Ready'}>
      {has('tables') && <><Field label="At the first table"><textarea className={s.input} rows={3} maxLength={300} value={f.first} onChange={up('first')} /></Field>{Take({ k: 'first' })}</>}
      {has('topics') && <><Field label="At the second table, if there are no topics"><textarea className={s.input} rows={3} maxLength={300} value={f.second} onChange={up('second')} /></Field>{Take({ k: 'second' })}</>}</Part>}
    {has('topics') && <Part title="Topics for the second table" state={named.length > 1 && some(named.length, 'topic')}>
      <p className={s.note}>People choose one as they come in. With none, the second table is mixed like the first.</p>
      {said.length > 0 && <dl className={s.facts} style={{ marginTop: 0 }}><div><dt>What they'd love to talk about</dt><dd>{said.map(([who, what]) => <span key={who} style={{ display: 'block', marginBottom: 6 }}>{what} <span className={s.meta}>{who}</span></span>)}</dd></div></dl>}
      {topics.map((t, i) => <Field key={i} label={`Table ${i + 1}`}><input className={s.input} value={t} maxLength={80} onChange={e => { setTopics(topics.map((x, j) => (j === i ? e.target.value : x))); setSaved(false) }} /></Field>)}</Part>}
    {has('pairs') && <Part title="This or That" state={pairs.length > 0 && some(pairs.length, 'pair')}><Field label="One pair on each line, with a / between them"><textarea className={s.input} rows={8} value={f.pairs} onChange={up('pairs')} /></Field></Part>}
    {has('stories') && One({ k: 'story', title: 'Whose story is this?', label: 'What you ask them to send in' })}
    {has('toast') && One({ k: 'toast', title: 'Raise a glass', label: 'What they toast' })}
    {has('promise') && One({ k: 'promise', title: 'Private commitments', label: 'How the sentence starts' })}
    <Part title="Spy missions" state={f.spies.length > 0 && some(f.spies.length, 'mission')}>
      {f.spies.map((m, i) => <div key={i} style={{ marginBottom: 20 }}><Field label={`Mission ${i + 1}`}><input className={s.input} value={m.title} maxLength={60} placeholder="Its name" onChange={e => spy(i, { title: e.target.value })} /></Field><textarea className={s.input} aria-label={`What mission ${i + 1} asks`} rows={5} maxLength={500} value={m.brief} onChange={e => spy(i, { brief: e.target.value })} /><button className={s.plain} onClick={() => put({ spies: f.spies.filter((_, j) => j !== i) })}>Remove this mission</button></div>)}
      {f.spies.length < 6 && <button className={s.second} style={{ marginBottom: 10 }} onClick={() => put({ spies: [...f.spies, { title: '', brief: '' }] })}>Add a mission</button>}</Part>
    <Part title="Playlist and after-room links" state={LINKS.some(([k]) => links[k]) && 'Ready'}>{LINKS.map(([k, label]) => <Field key={k} label={label}><input className={s.input} type="url" inputMode="url" value={links[k] || ''} onChange={e => { setLinks({ ...links, [k]: e.target.value }); setSaved(false) }} /></Field>)}</Part>
    <Part title="Your notes" state={Object.values(f.notes).some(Boolean) && 'Ready'}><p className={s.note}>What to say, what to play, what not to forget. Only you see these.</p>
      {run.map(k => <Field key={k} label={PARTS[k][0]}><textarea className={s.input} rows={3} maxLength={1500} value={f.notes[k] || ''} onChange={e => put({ notes: { ...f.notes, [k]: e.target.value } })} /></Field>)}</Part>
    {!saved && <button className={s.main} style={{ marginTop: 20 }} onClick={save}>Save</button>}
  </>
}
