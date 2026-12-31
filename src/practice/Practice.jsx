// The practice copy: be the host or a guest, on any day, with made-up people. Built with: npm run practice
import { useState } from 'react'
import ReactDOM from 'react-dom/client'
import PeopleApp from '../people/PeopleApp.jsx'
import EditionsApp from '../editions/EditionsApp.jsx'
import MeApp from '../me/MeApp.jsx'
import { setToday } from './db.js'
import '../index.css'
import s from './Practice.module.css'

const WHO = [['host', 'The host'], ['tolu', 'Tolu, a guest'], ['bayo', 'Bayo, a member'], ['kemi', 'Kemi, booked']]
const DAYS = [['2027-02-21', '21 February'], ['2027-02-23', '23 February'], ['2027-03-15', '15 March'], ['2027-03-22', '22 March'], ['2027-03-26', '26 March']]
function Practice() {
  const [who, setWho] = useState('host'), [day, setDay] = useState('2027-02-23'), [place, setPlace] = useState('editions')
  setToday(day)
  return <>
    <div className={s.bar}>
      <p>For testing only. Guests never see this strip.</p>
      <label><span>See the site as</span><select value={who} onChange={e => setWho(e.target.value)}>{WHO.map(([k, t]) => <option key={k} value={k}>{t}</option>)}</select></label>
      <label><span>Pretend today is</span><select value={day} onChange={e => setDay(e.target.value)}>{DAYS.map(([k, t]) => <option key={k} value={k}>{t}</option>)}</select></label>
    </div>
    {who !== 'host' ? <MeApp key={who} token={`practice-page-${who}`} today={day} />
      : place === 'people' ? <PeopleApp nav={setPlace} /> : <EditionsApp key={day} nav={setPlace} today={day} />}
  </>
}
ReactDOM.createRoot(document.getElementById('root')).render(<Practice />)
