// The host's pages as one app: tapping along the strip swaps the page without loading the site again.
import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase.js'
import PeopleApp from '../people/PeopleApp.jsx'
import EditionsApp from '../editions/EditionsApp.jsx'
import { CalendarApp, AfterRoomApp, TopicsApp } from '../year/YearApps.jsx'
import h from '../reg/Host.module.css'
import s from '../people/People.module.css'

const PLACES = { calendar: CalendarApp, people: PeopleApp, topics: TopicsApp, editions: EditionsApp, afterroom: AfterRoomApp }
const read = () => { const q = new URLSearchParams(window.location.search), at = window.location.pathname.split('/')[2]; return { place: PLACES[at] ? at : 'calendar', id: q.get('open') || '', tab: q.get('tab') || '', n: 0 } }

export default function HostApp() {
  const [at, setAt] = useState(read), [refused, setRefused] = useState(false)
  useEffect(() => {
    const back = () => setAt(a => ({ ...read(), n: a.n + 1 })), no = () => setRefused(true)
    window.addEventListener('popstate', back); window.addEventListener('not-a-host', no)
    return () => { window.removeEventListener('popstate', back); window.removeEventListener('not-a-host', no) }
  }, [])
  function nav(place, id = '', tab = '') {
    window.history.pushState(null, '', `/host/${place}${id ? `?open=${id}&tab=${tab}` : ''}`)
    setAt(a => ({ place, id, tab, n: a.n + 1 })); window.scrollTo(0, 0)
  }
  if (refused) return <div className={h.page}><div className={h.col}><p className={s.empty}>This email doesn't have host access.</p>
    <button className={s.second} onClick={() => supabase.auth.signOut().then(() => window.location.assign('/host'))}>Sign in with another email</button></div></div>
  const Place = PLACES[at.place]
  return <Place key={at.n} nav={nav} start={at.id ? [at.id, at.tab || 'bookings'] : undefined} />
}
