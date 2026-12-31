// Fishbowl on one phone, passed round the table. Same list for three rounds:
// describe it, then one word only, then act it out. 60-second turns, two teams.
import { useEffect, useState } from 'react'
import s from './Fishbowl.module.css'

const ITEMS = [
  'Danfo', 'Jollof rice', 'Owambe', 'Aso ebi', 'Okada', 'Third Mainland Bridge', 'NEPA has taken light', 'Japa',
  'Detty December', 'Suya', 'Agbero', 'Mama Put', 'Bole and fish', 'Tokunbo', 'Gele', 'Small chops',
  'Fuel queue', 'Village people', 'Sapa', 'Big Brother Naija', 'Nollywood', 'Generator', 'Pepper soup', 'Point and kill',
  'Wizkid', 'Burna Boy', 'Tiwa Savage', 'Fela', 'Jenifa', 'Aki and Paw Paw', 'Super Eagles', 'Jay-Jay Okocha',
  'Who is your father?', 'No wahala', 'Body no be firewood', 'Shine your eye', 'God when?', 'Traffic on a Friday',
  'Wedding MC', 'Mallam at the corner shop', 'Lagos landlord', 'Two years rent upfront',
]
const RULE = ['', 'Describe it. Any words except the ones on the card.', 'One word only.', 'Act it out. No words, no sounds.']
const TURN = 60
const KEY = 'n2my_fishbowl'
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]] } return a }
const fresh = () => ({ round: 1, bowl: shuffle(ITEMS), team: 0, scores: [0, 0], ends: null, done: false })
const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || fresh() } catch { return fresh() } }

export default function Fishbowl() {
  const [g, setG] = useState(load)
  const [now, setNow] = useState(Date.now())
  useEffect(() => { try { localStorage.setItem(KEY, JSON.stringify(g)) } catch {} }, [g])
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 250); return () => clearInterval(t) }, [])
  useEffect(() => { // keep the phone awake while it's passed round
    let lock = null
    navigator.wakeLock?.request('screen').then(l => { lock = l }).catch(() => {})
    return () => { lock?.release?.() }
  }, [])

  const left = g.ends ? Math.max(0, Math.ceil((g.ends - now) / 1000)) : 0
  const playing = g.ends && left > 0
  // Time's up: the turn passes to the other team; the card in hand goes back in the bowl
  useEffect(() => { if (g.ends && left === 0) setG(x => ({ ...x, ends: null, team: 1 - x.team, bowl: shuffle(x.bowl) })) }, [left, g.ends])

  const start = () => setG(x => ({ ...x, ends: Date.now() + TURN * 1000 }))
  const got = () => setG(x => {
    const bowl = x.bowl.slice(1), scores = x.scores.slice(); scores[x.team]++
    if (bowl.length) return { ...x, bowl, scores }
    return x.round === 3 ? { ...x, bowl, scores, ends: null, done: true } : { ...x, bowl, scores, ends: null, roundOver: true }
  })
  const skip = () => setG(x => ({ ...x, bowl: [...x.bowl.slice(1), x.bowl[0]] }))
  const nextRound = () => setG(x => ({ ...x, round: x.round + 1, bowl: shuffle(ITEMS), roundOver: false }))
  const [sure, setSure] = useState(false), reset = () => { if (sure || g.done) { setG(fresh()); setSure(false) } else { setSure(true); setTimeout(() => setSure(false), 4000) } }

  const [a, b] = g.scores
  return (
    <div className={s.page}>
      <header className={s.top}>
        <span className={s.brand}>FISHBOWL</span>
        <span className={s.score}><span className={g.team === 0 ? s.on : ''}>Team 1 · {a}</span><span className={g.team === 1 ? s.on : ''}>Team 2 · {b}</span></span>
      </header>

      {g.done ? (
        <main className={s.mid}>
          <p className={s.eyebrow}>Game over</p>
          <h1 className={s.big}>{a === b ? "It's a draw" : `Team ${a > b ? 1 : 2} wins`}</h1>
          <p className={s.rule}>{a} to {b}</p>
          <button className={s.ghost} onClick={reset}>Play again</button>
        </main>
      ) : g.roundOver ? (
        <main className={s.mid}>
          <p className={s.eyebrow}>Round {g.round} done</p>
          <h1 className={s.big}>Round {g.round + 1}</h1>
          <p className={s.rule}>{RULE[g.round + 1]}</p>
          <button className={s.go} onClick={nextRound}>Fill the bowl again</button>
        </main>
      ) : playing ? (
        <main className={s.mid}>
          <p className={`${s.clock} ${left <= 10 ? s.hurry : ''}`}>{left}</p>
          <h1 className={s.card}>{g.bowl[0]}</h1>
          <div className={s.pair}>
            <button className={s.ghost} onClick={skip}>Skip</button>
            <button className={s.go} onClick={got}>Got it</button>
          </div>
          <p className={s.small}>{g.bowl.length} left in the bowl</p>
        </main>
      ) : (
        <main className={s.mid}>
          <p className={s.eyebrow}>Round {g.round} of 3 · {g.bowl.length} in the bowl</p>
          <h1 className={s.big}>Team {g.team + 1}, your turn</h1>
          <p className={s.rule}>{RULE[g.round]}</p>
          <button className={s.go} onClick={start}>Start {TURN} seconds</button>
          <p className={s.small}>Only the person holding the phone looks at the screen.</p>
        </main>
      )}

      {!playing && !g.done && <button className={s.reset} onClick={reset}>{sure ? 'Tap again to clear the scores' : 'Start over'}</button>}
    </div>
  )
}
