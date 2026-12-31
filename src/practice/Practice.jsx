// The practice copy: be the host or a guest, on any day, with made-up people. Built with: npm run practice
import { useState } from 'react'
import ReactDOM from 'react-dom/client'
import PeopleApp from '../people/PeopleApp.jsx'
import EditionsApp from '../editions/EditionsApp.jsx'
import { CalendarApp, AfterRoomApp, ThemesApp } from '../year/YearApps.jsx'
import RoomScreen from '../screen/RoomScreen.jsx'
import JoinApp from '../join/JoinApp.jsx'
import Fishbowl from '../screen/Fishbowl.jsx'
import App from '../App.jsx'
import MeApp from '../me/MeApp.jsx'
import '@fontsource/bebas-neue/latin-400.css'
import '@fontsource/cormorant-garamond/latin-400.css'
import '@fontsource/cormorant-garamond/latin-400-italic.css'
import '@fontsource/cormorant-garamond/latin-600.css'
import '@fontsource/cormorant-garamond/latin-600-italic.css'
import '@fontsource/dm-sans/latin-400.css'
import '@fontsource/dm-sans/latin-500.css'
import { setToday } from './db.js'
import '../index.css'
import s from './Practice.module.css'

const WHO = [['host', 'The host'], ['tolu', 'Tolu, a guest'], ['bayo', 'Bayo, a member'], ['kemi', 'Kemi, booked'], ['screen', 'The TV'], ['front', 'The front page'], ['join', 'Someone new'], ['fishbowl', 'Fishbowl']]
const DAYS = [['2027-02-21', '21 February'], ['2027-02-23', '23 February'], ['2027-03-15', '15 March'], ['2027-03-22', '22 March'], ['2027-03-28', 'The evening'], ['2027-04-02', '2 April']]
const PLACES = { calendar: CalendarApp, editions: EditionsApp, people: PeopleApp, afterroom: AfterRoomApp, themes: ThemesApp }
function Practice() {
  const [who, setWho] = useState('host'), [day, setDay] = useState('2027-02-23'), [at, setAt] = useState(['calendar'])
  const Place = PLACES[at[0]] || CalendarApp, nav = (...to) => { setAt([...to, ...(to.length > 1 ? [] : ['', '', Date.now()])]); window.scrollTo(0, 0) }
  setToday(day)
  return <>
    <div className={s.bar}>
      <p>For testing only. Guests never see this strip.</p>
      <label><span>See the site as</span><select value={who} onChange={e => setWho(e.target.value)}>{WHO.map(([k, t]) => <option key={k} value={k}>{t}</option>)}</select></label>
      <label><span>Pretend today is</span><select value={day} onChange={e => setDay(e.target.value)}>{DAYS.map(([k, t]) => <option key={k} value={k}>{t}</option>)}</select></label>
    </div>
    {who === 'screen' ? <RoomScreen roomKey="practice-momentum" /> : who === 'front' ? <App key={day} /> : who === 'join' ? <JoinApp /> : who === 'fishbowl' ? <Fishbowl /> : who !== 'host' ? <MeApp key={who} token={`practice-page-${who}`} today={day} />
      : <Place key={day + at.join()} nav={nav} today={day} openScreen={setWho} start={at[1] ? [at[1], at[2]] : undefined} />}
  </>
}
ReactDOM.createRoot(document.getElementById('root')).render(<Practice />)
