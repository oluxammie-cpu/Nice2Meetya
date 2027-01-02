// Practice: a host's own space with made-up guests who arrive, vote and answer by themselves.
import { Oops, text, one, type Row, type Store, type Env } from './core.ts'
import { addDays } from './terms.ts'
import { STYLES } from './parts.ts'
import { askedNow, eveningGuest } from './evening_core.ts'
import { tasksFor } from './jobs.ts'
import { LOYALTY, kitOf } from '../../../src/library/kit.js'

const YOU = 'practice-you-', GUEST = 'practice-guest-', LATE = GUEST + 'late-', OUT = GUEST + 'out-'
const TERMS = { price_kobo: 4500000, deposit_kobo: 1000000, half_days: 14, move_days: 7, full_days: 2 }
const TOPICS = ['Money between friends', 'Starting again at forty', 'Raising children in Lagos']
const MENU = [{ name: 'Jollof and fried rice', note: 'With fried plantain' }, { name: 'Efo riro', note: 'Spinach stew with pounded yam' }, { name: 'Grilled chicken', note: '' }, { name: 'Asun', note: 'Smoked goat meat, spicy' }, { name: 'Garden salad', note: '' }]

// name, work, been before, what they'd love to talk about, what they could use help with, side of Lagos
const ROOM: [string, string, boolean, string, string, string][] = [
  ['Zainab Musa', 'Paediatrician', true, 'Whether children owe their parents', '', 'Island'],
  ['Dapo Shonibare', 'Film producer', true, '', 'Someone who understands export paperwork', 'Island'],
  ['Ada Nwosu', 'Runs a bakery', false, 'Leaving a good job', 'A reliable generator engineer', 'Mainland'],
  ['Femi Ojo', 'Civil engineer', true, '', '', 'Mainland'],
  ['Halima Sani', 'Runs a school', false, 'Raising children far from family', 'A good maths teacher', 'Mainland'],
  ['Seun Ade', 'Investment analyst', true, 'Lending money to family', '', 'Island'],
  ['Ngozi Udo', 'Pharmacist', false, '', 'Shop space in Surulere', 'Mainland'],
  ['Amaka Eke', 'Data analyst', true, 'Friends who drift apart', '', 'Mainland'],
  ['Kunle Alabi', 'Structural engineer', false, '', '', 'Island'],
  ['Rita Essien', 'Brand manager', true, 'Working for people you admire', 'A photographer for products', 'Island'],
  ['Tunde Cole', 'Photographer', false, '', '', 'Mainland'],
  ['Yemi Bello', 'Restaurant owner', true, '', '', 'Mainland'],
]
const LIST: [string, string][] = [['Ifeoma Obi', 'Lawyer'], ['Chidi Eze', 'Product designer'], ['Hassan Bello', ''], ['Bisi Adeyemi', 'Runs a travel agency'], ['Emeka Okoro', 'Accountant']]

type Put = (table: string, rows: Row[]) => Promise<unknown>
// One of the crew is played by a real person, the other looks after themselves
const crewOf = (org: string, env: Env) => [['Dele Akin', 'arrivals', YOU], ['Ronke Ade', 'photos', GUEST]].map(([name, job, t], i) => ({ organiser_id: org, name, job, phone: '23470000009' + String(i + 1).padStart(2, '0'), token: t + 'crew-' + env.code(12) }))

/** Fills an empty practice space: an evening tonight, one five weeks away, and people at every stage. */
export async function fillPractice(put: Put, org: string, env: Env) {
  const id = () => crypto.randomUUID(), day = (n: number) => addDays(env.today, n), at = (n: number) => `${day(n)}T10:00:00.000Z`, code = () => env.code(12)
  const people: Row[] = [], passes: Row[] = [], bookings: Row[] = [], payments: Row[] = []
  const tonight = id(), next = id(), later = id()
  const person = (name: string, work: string, status: string, token: string, x: Row = {}) => {
    const p = { id: id(), organiser_id: org, name, phone: '2347000000' + String(people.length + 1).padStart(3, '0'), email: '', status, work, story: work, area: '', came_through: '', attended: [], asked_at: null, token: token && token + code(), ...x }
    people.push(p); return p
  }
  const invite = (p: Row, edition_id: string, sent = true, by: string | null = null, line = '') => passes.push({ organiser_id: org, edition_id, person_id: p.id, invited_by: by, line, sent_at: sent ? at(-9) : null })
  const book = (p: Row, edition_id: string, paid: number, x: Row = {}) => {
    const b = { id: id(), organiser_id: org, edition_id, person_id: p.id, status: 'reserved', ...TERMS, share: 'all', topic: '', ask: '', prepared: true, diet: '', later_topic: '', started_at: at(-8), ...x }
    bookings.push(b); payments.push({ organiser_id: org, booking_id: b.id, amount_kobo: paid, fee_kobo: 0, reference: 'practice-' + env.code(16), status: 'paid', paid_at: at(-8) })
  }
  const last = [{ label: 'The last evening', date: day(-92) }], before = [...last, { label: 'The one before', date: day(-183) }]
  const edition = (eid: string, date: string, x: Row) => ({ id: eid, organiser_id: org, theme: '', about: '', date, venue: 'The practice room', status: 'open', stage: '', stage_at: null, run: STYLES.theme.run, kit: {}, mains: MENU, table_topics: [], opens_members: day(-10), opens_waitlist: day(-5), screen_key: 'practice-' + code(), links: {}, ...TERMS, seats: 20, guests_each: 1, ...x })

  // The three a real person can play, on their own phone
  const bayo = person('Bayo Martins', 'Runs a logistics company', 'attended', YOU, { attended: before, area: 'Mainland' })
  const kemi = person('Kemi Lawal', 'Architect', 'invited', YOU, { came_through: 'Bayo Martins', area: 'Island' })
  const tolu = person('Tolu Bankole', '', 'invited', YOU, { came_through: 'Bayo Martins', area: 'Mainland' })
  invite(bayo, tonight); book(bayo, tonight, 4500000, { topic: 'Friends in business', ask: 'Drivers I can trust', later_topic: TOPICS[0] })
  invite(kemi, tonight, true, bayo.id, 'I thought of you because you always ask the question everyone else is avoiding.'); book(kemi, tonight, 2500000, { prepared: false, share: '' })
  invite(tolu, next, true, bayo.id, "I thought of you because you've been asking who can help with the school. She'll be at this table.")

  ROOM.forEach(([name, work, been, topic, ask, area], i) => {
    const p = person(name, work, been ? 'attended' : 'invited', name === 'Tunde Cole' ? LATE : name === 'Yemi Bello' ? OUT : GUEST, { attended: been ? (i % 4 ? last : before) : [], area, email: i % 3 ? '' : `${name.split(' ')[0].toLowerCase()}@example.com` })
    invite(p, tonight); book(p, tonight, name === 'Femi Ojo' ? 2500000 : 4500000, { share: i % 3 ? 'all' : 'work', topic, ask, later_topic: TOPICS[i % 3], diet: i === 4 ? 'Peanuts' : '' })
    if (been) { invite(p, next); if (i % 4 !== 1) book(p, next, i % 4 ? 1000000 : 2500000, { prepared: false }) }
  })
  LIST.forEach(([name, work], i) => person(name, work, 'waitlist', GUEST, { asked_at: i < 2 ? at(-2) : null }))

  await put('people', people)
  await put('editions', [
    edition(tonight, env.today, { theme: LOYALTY.word, about: LOYALTY.about, table_topics: TOPICS, kit: { ...kitOf(LOYALTY), notes: { doors: 'Playlist on, low. Introduce first-timers to someone who has been before.', dinner: 'Thank everyone for coming, then let them eat before you read the asks.' } } }),
    edition(next, day(35), {}), edition(later, day(126), { status: 'planned', venue: '', mains: [], opens_members: null, opens_waitlist: null }),
  ])
  await put('passes', passes); await put('bookings', bookings); await put('payments', payments); await put('crew', crewOf(org, env))
}

/** What the practice strip needs: tonight's evening, and who you can play on a phone. */
export async function practiceView(s: Store, org: string, env: Env) {
  const eds = (await s.all('editions', { organiser_id: org })).filter(e => String(e.screen_key).startsWith('practice-')).sort((a, b) => a.date.localeCompare(b.date)), tonight = eds[0]
  // Picked up again on another day, the evening is still tonight
  if (tonight && tonight.stage !== 'done' && tonight.date < env.today) await s.set('editions', { id: tonight.id }, { date: env.today })
  const you = (await s.all('people', { organiser_id: org })).filter(p => p.token.startsWith(YOU)).sort((a, b) => a.phone.localeCompare(b.phone))
  let crew = await s.all('crew', { organiser_id: org })
  if (!crew.length) { for (const c of crewOf(org, env)) await s.add('crew', c); crew = await s.all('crew', { organiser_id: org }) } // spaces opened before there was a crew
  return { edition_id: tonight?.id || '', you: [...you, ...crew.filter(c => c.token.startsWith(YOU)).map(c => ({ ...c, crew: true }))].map(p => ({ name: p.name, token: p.token, crew: !!p.crew })) }
}

const WORDS = ['family', 'mother', 'God', 'family', 'myself', 'wife', 'friends', 'team', 'family', 'nobody', 'brother', 'friends']
const STORIES = ['I moved to a city where I knew one person, and she was travelling that week.', 'I turned down a job I had already told everyone about.', 'I learnt to swim at thirty-eight, in the shallow end, with children.', 'I called an old friend after six years and we spoke for three hours.']
const pick = <T>(xs: T[]) => xs[Math.floor(Math.random() * xs.length)]
const some = <T>(xs: T[], n: number) => xs.map(x => [Math.random(), x] as const).sort((a, b) => a[0] - b[0]).slice(0, n).map(x => x[1])

/** Each time the host's page looks, a few of the made-up guests do what a guest would do next. */
export async function stir(s: Store, org: string, env: Env) {
  const ed = (await s.all('editions', { organiser_id: org, status: 'open' })).find(e => e.stage && e.stage !== 'done')
  if (!ed) return
  const [bookings, people] = await Promise.all([s.all('bookings', { edition_id: ed.id, status: 'reserved' }), s.all('people', { organiser_id: org })])
  const who = new Map(people.map(p => [p.id, p])), guests = bookings.map(b => ({ b, p: who.get(b.person_id)! })).filter(x => x.p?.token.startsWith(GUEST))
  const act = (p: Row, a: Row) => eveningGuest(s, p, a, env).catch(e => { if (!(e instanceof Oops)) throw e })

  for (const c of await s.all('crew', { organiser_id: org })) if (c.token.startsWith(GUEST)) {
    const log = (await one(s, 'crew_log', { edition_id: ed.id, crew_id: c.id })) || await s.add('crew_log', { organiser_id: org, edition_id: ed.id, crew_id: c.id }), done: string[] = log.done || [], next = tasksFor(c.job, ed.stage).find(t => !done.includes(t.key))
    if (!log.here_at || (next && Math.random() < 0.3)) await s.set('crew_log', { id: log.id }, log.here_at ? { done: [...done, next!.key] } : { here_at: env.now })
  }

  const late = ed.stage !== 'doors', away = guests.filter(x => !x.b.arrived_at && !x.p.token.startsWith(OUT) && (late || !x.p.token.startsWith(LATE)))
  for (const x of some(away, late ? 1 : 2)) await act(x.p, { action: 'here' })

  const here = guests.filter(x => x.b.arrived_at), now = askedNow(ed)
  if (now && now.kind !== 'talk') {
    const done = new Set((await s.all('answers', { edition_id: ed.id, key: now.key })).map(a => a.person_id)), answer = ed.kit?.moments?.[ed.item_no]?.answer || 100
    for (const x of some(here.filter(x => !done.has(x.p.id)), 3)) await act(x.p, { action: 'answer', key: now.key, value: now.kind === 'choice' ? String(Math.floor(Math.random() * now.options.length)) : now.kind === 'guess' ? String(Math.round(answer * (0.5 + Math.random()))) : now.kind === 'story' ? pick(STORIES) : pick(WORDS) })
  }
  if (ed.stage === 'closing') {
    const done = new Set((await s.all('wishes', { edition_id: ed.id })).map(w => w.person_id)), room = bookings.filter(b => b.arrived_at).map(b => b.person_id)
    for (const x of some(here.filter(x => !done.has(x.p.id)), 3)) await act(x.p, { action: 'more_time', people: some(room.filter(id => id !== x.p.id), 1 + Math.floor(Math.random() * 2)) })
  }
}

/** Paying in practice: the booking and the balance behave as they would, and no money moves. */
export async function pretendPay(s: Store, b: Row, env: Env) {
  const p = String(b.token || '').startsWith('practice-') ? await one(s, 'people', { token: text(b.token, 80) }) : null
  const org = p && await one(s, 'organisers', { id: p.organiser_id }), ed = org?.practice_for && await one(s, 'editions', { id: b.edition_id, organiser_id: org.id })
  if (!p || !ed) throw new Oops("This link isn't one of ours.")
  let bk = (await s.all('bookings', { edition_id: ed.id, person_id: p.id })).find(x => ['started', 'reserved'].includes(x.status))
  const terms = Object.fromEntries(Object.keys(TERMS).map(k => [k, ed[k]])), price = bk?.price_kobo ?? (p.status === 'attended' && ed.member_price_kobo || ed.price_kobo)
  const paid = bk ? (await s.all('payments', { booking_id: bk.id, status: 'paid' })).reduce((t, x) => t + x.amount_kobo, 0) : 0, amount = Math.round(Number(b.amount_kobo))
  if (!(amount > 0 && amount <= price - paid)) throw new Oops('Choose an amount up to what is left to pay.')
  if (text(b.email, 200)) await s.set('people', { id: p.id }, { email: text(b.email, 200).toLowerCase() })
  if (!bk) bk = await s.add('bookings', { ...terms, price_kobo: price, deposit_kobo: Math.min(ed.deposit_kobo, price), organiser_id: org!.id, edition_id: ed.id, person_id: p.id, status: 'reserved', started_at: env.now })
  if (bk.status === 'started') await s.set('bookings', { id: bk.id }, { status: 'reserved' })
  await s.add('payments', { organiser_id: org!.id, booking_id: bk.id, amount_kobo: amount, fee_kobo: 0, reference: 'practice-' + env.code(16), status: 'paid', paid_at: env.now })
  return { ok: true }
}
