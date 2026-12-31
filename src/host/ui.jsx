// Pieces the host pages share
import { useState } from 'react'
import { waLink } from '../reg/api.js'
import { PRACTICE } from '../lib/backend.js'
import { first } from '../people/lib.js'
import s from '../people/People.module.css'

export const some = (n, one, many = one + 's') => `${n} ${n === 1 ? one : many}`
export const Field = ({ label, children }) => <label className={s.f}><span>{label}</span>{children}</label>

// A button that asks once more, in place, before doing something that can't be undone
export function Sure({ className, children, ask, yes, onYes, disabled }) {
  const [asking, setAsking] = useState(false)
  if (!asking) return <button className={className} disabled={disabled} onClick={() => setAsking(true)}>{children}</button>
  return <div className={s.sure} role="group" aria-label={ask}>
    <p>{ask}</p>
    <button className={s.main} autoFocus onClick={() => { setAsking(false); onYes() }}>{yes}</button>
    <button className={s.plain} onClick={() => setAsking(false)}>No, go back</button>
  </div>
}

export function openWhatsApp(words, phone) {
  if (!PRACTICE) window.open(waLink(words, phone), '_blank', 'noopener') // practice people have no real numbers
}

// Going through WhatsApp, one person at a time. The list is fixed when it starts.
export function SendQueue({ people, words, sent, done }) {
  const [list] = useState(people), [at, setAt] = useState(0)
  const p = list[at]
  const next = () => (at + 1 < list.length ? setAt(at + 1) : done(true))
  if (!p) return null
  return <>
    <p className={s.lead}>{at + 1} of {list.length}</p>
    <h2 className={s.h}>{p.name}</h2>
    <div className={s.bubble}>{words(p)}</div>
    <button className={s.main} onClick={() => { openWhatsApp(words(p), p.phone); sent(p, words(p)); setTimeout(next, 400) }}>Open WhatsApp</button>
    <button className={s.plain} onClick={next}>Skip {first(p.name)}</button>
    <button className={s.plain} onClick={() => done(false)}>Stop here</button>
  </>
}

const PLACES = [['calendar', 'Calendar'], ['people', 'People'], ['topics', 'Topics'], ['editions', 'Editions'], ['afterroom', 'After-room']] // the order the work happens in
export const goTo = (nav, place, id = '', tab = '') => (nav ? nav(place, id, tab) : window.location.assign(place ? `/host/${place}${id ? `?open=${id}&tab=${tab}` : ''}` : '/host'))
export const HostNav = ({ at, nav }) => <header className={s.strip}>
  <a className={s.house} href="/host" onClick={nav && (e => { e.preventDefault(); nav('calendar') })}>NICE2<span>MEETYA!</span></a>
  <nav aria-label="Host pages">{PLACES.map(([k, label]) => <a key={k} href={`/host/${k}`} className={k === at ? s.at : ''} aria-current={k === at ? 'page' : undefined} onClick={nav && (e => { e.preventDefault(); nav(k) })}>{label}</a>)}</nav>
</header>
