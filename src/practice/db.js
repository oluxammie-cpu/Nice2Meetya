import { STYLES } from '../../supabase/functions/_shared/parts.ts'
import { normPhone } from '../../supabase/functions/_shared/core.ts'
import { kitFor } from '../library/themes.js'
// The practice copy: made-up people, pretend payments, nothing saved or sent.
// It runs the same booking rules as the real site, on data held in memory.
const reunion = [{ label: 'The Reunion', date: '2026-12-29' }], june = [{ label: 'Edition VIII', date: '2026-06-27' }]
export const ORG = 'org'
let n = 100
const P = (id, name, status, work, area, extra = {}) => ({ id: 'p' + id, organiser_id: ORG, name, phone: '2348010000' + String(id).padStart(3, '0'), email: '', status, work, help: '', meet: '', area, story: work, came_through: '', note: '', attended: [], no_invites: false, asked_at: null, token: 'practice-page-' + name.split(' ')[0].toLowerCase(), ...extra })
const terms = { price_kobo: 4500000, deposit_kobo: 1000000, half_days: 14, move_days: 7, full_days: 2 }
const E = (id, theme, date, extra = {}) => ({ id, organiser_id: ORG, theme, about: '', stage: '', table_topics: [], kit: {}, mains: [], serving: 'buffet', member_price_kobo: null, item_no: 0, reveal: false, asking: null, run: STYLES.theme.run, notice: '', links: {}, timer_ends_at: null, stage_at: null, screen_key: 'practice-' + (theme || id).toLowerCase(), date, doors: '4pm', dinner: '7pm', venue: 'The Sojourner by Genesis, Ikeja GRA', ...terms, seats: 20, guests_each: 1, opens_members: null, opens_waitlist: null, status: 'open', ...extra })

export const T = {
  people: [
    P('01', 'Bayo Martins', 'attended', 'Runs a logistics company', 'Mainland', { help: 'Raising money, hiring drivers', meet: 'Someone in fintech', email: 'bayo@example.com', attended: [...reunion, ...june] }),
    P('02', 'Kemi Lawal', 'attended', 'Architect', 'Island', { help: 'Building plans and approvals', meet: 'People who run restaurants', came_through: 'Bayo Martins', email: 'kemi@example.com', attended: reunion }),
    P('03', 'Zainab Musa', 'attended', 'Paediatrician', 'Island', { help: 'Child health', attended: june }),
    P('04', 'Dapo Shonibare', 'attended', 'Film producer', 'Island', { attended: june, email: 'dapo@example.com' }),
    P('05', 'Tolu Bankole', 'invited', 'Finance manager', 'Mainland', { came_through: 'Bayo Martins' }),
    P('06', 'Ifeoma Obi', 'waitlist', 'Lawyer', 'Mainland', { note: 'Call on Saturday' }),
    P('07', 'Chidi Eze', 'waitlist', 'Product designer', ''),
    P('08', 'Hassan Bello', 'waitlist', '', ''),
  ],
  editions: [
    E('e1', 'Momentum', '2027-03-28', { about: 'Moving is not the same as going somewhere.', links: { playlist: 'https://open.spotify.com/', afterroom: 'https://chat.whatsapp.com/' }, kit: { ...kitFor('Momentum'), notes: { doors: 'Playlist on, low. Introduce first-timers to someone who has been before.', dinner: 'Thank everyone for coming, then let them eat before you read the asks.' } }, table_topics: ['Money between friends', 'Starting again at forty', 'Raising children in Lagos'], guests_each: 2, mains: [{ name: 'Jollof and fried rice', note: 'With fried plantain' }, { name: 'Efo riro', note: 'Spinach stew with pounded yam' }, { name: 'Grilled chicken', note: '' }, { name: 'Asun', note: 'Smoked goat meat, spicy' }, { name: 'Fish stew', note: 'Croaker in spicy tomato' }, { name: 'Garden salad', note: '' }], opens_members: '2027-02-22', opens_waitlist: '2027-03-08' }),
    E('e2', '', '2027-06-26', { venue: '', status: 'planned' }), E('e3', '', '2027-10-01', { serving: 'choose', mains: [{ name: 'Efo riro', note: 'Spinach stew with pounded yam and goat meat' }, { name: 'Fish stew', note: 'Croaker in spicy tomato, with jollof rice' }, { name: 'Chicken biryani', note: 'Basmati rice and aromatic spices' }, { name: 'Tuscan chicken pasta', note: 'Sun-dried tomatoes, spinach and parmesan' }, { name: 'Margherita pizza', note: 'Tomato, mozzarella and spinach; vegetarian' }], }),
    E('e4', 'The Reunion', '2027-12-28', { status: 'planned', guests_each: 2, price_kobo: 4500000, member_price_kobo: 2500000, run: STYLES.reunion.run }),
  ],
  passes: [
    { id: 'x1', organiser_id: ORG, edition_id: 'e1', person_id: 'p02', invited_by: null, line: '', answer: '', later_id: null, sent_at: '2027-02-22T09:00:00Z' },
    { id: 'x2', organiser_id: ORG, edition_id: 'e1', person_id: 'p04', invited_by: null, line: '', answer: 'later', later_id: 'e2', sent_at: '2027-02-22T09:00:00Z' },
    { id: 'x3', organiser_id: ORG, edition_id: 'e1', person_id: 'p05', invited_by: 'p01', line: "I thought of you because you've been asking who can help with the school. She'll be at this table.", answer: '', later_id: null, sent_at: '2027-02-23T09:00:00Z' },
  ],
  bookings: [{ id: 'b1', organiser_id: ORG, edition_id: 'e1', person_id: 'p02', status: 'reserved', ...terms, share: 'all', topic: 'Partners and money in business', ask: 'A good structural engineer', prepared: true, moved_from: null, mission: null, arrived_at: null, later_topic: '', main: '', diet: '', ask_read: false, started_at: '2027-02-22T10:00:00Z' }],
  payments: [{ id: 'y1', organiser_id: ORG, booking_id: 'b1', amount_kobo: 1000000, fee_kobo: 25400, reference: 'n2e-practice', status: 'paid', paid_at: '2027-02-22T10:00:00Z' }],
  messages: [
    { id: 'm1', title: 'Are you still interested?', body: "Hi {first name}, it's Sam from Nice2Meetya! You asked about joining us a while back and I haven't forgotten. Our next evening is on Easter Sunday, 28 March; are you still interested? If you are, let me know a good time and I'll give you a quick call.", updated_at: '2026-12-31T10:00:00Z' },
    { id: 'm2', title: 'The 2027 dates', body: "Hi {first name}, happy new year!\n\nNice2Meetya! holds on 28 March, 26 June, 1 October and 28 December this year. Please put them in your calendar now; seats for March open on 22 February and you'll hear before anyone else.\n\nSam", updated_at: '2026-12-31T09:00:00Z' },
  ],
  sends: [], organisers: [{ id: ORG, name: 'Nice2Meetya!' }], answers: [], promises: [], seats: [], wishes: [], bonds: [], coffees: [], coffee_people: [], posts: [],
  plans: [{ id: 'k1', organiser_id: ORG, key: '', date: '2027-02-27', title: 'Visit the island venue for June', done: false }],
  headings: [{ id: 'h1', organiser_id: ORG, name: 'Money between friends', votes: null, created_at: '1' }, { id: 'h2', organiser_id: ORG, name: 'Changing careers', votes: null, created_at: '2' }],
  topics: [['p01', 'Lending money to people you love', 'h1'], ['p03', 'When a friend becomes a business partner', 'h1'], ['p04', 'Leaving a good job for something uncertain', 'h2'], ['p02', 'Partners and money in business', null], ['p03', 'Looking after ageing parents', null]].map(([person_id, words, heading_id], i) => ({ id: 't' + i, organiser_id: ORG, person_id, booking_id: null, heading_id, words, created_at: String(i) })),
}
// Ten more people who have booked and paid, so the evening has a room to work with
;['Ada Nwosu,Runs a bakery', 'Femi Ojo,Civil engineer', 'Halima Sani,Runs a school', 'Seun Ade,Investment analyst', 'Ngozi Udo,Pharmacist', 'Tunde Cole,Photographer', 'Amaka Eke,Data analyst', 'Yemi Bello,Restaurant owner', 'Kunle Alabi,Structural engineer', 'Rita Essien,Brand manager'].forEach((x, i) => {
  const [name, work] = x.split(','), id = 'p' + (20 + i)
  T.people.push(P(20 + i, name, i % 2 ? 'attended' : 'invited', work, i % 3 ? 'Mainland' : 'Island', { attended: i % 2 ? june : [] }))
  T.passes.push({ id: 'xx' + i, organiser_id: ORG, edition_id: 'e1', person_id: id, invited_by: null, line: '', answer: '', later_id: null, sent_at: '2027-02-22T09:00:00Z' })
  T.bookings.push({ id: 'bb' + i, organiser_id: ORG, edition_id: 'e1', person_id: id, status: 'reserved', ...terms, share: ['all', 'work', 'all'][i % 3], topic: '', ask: ['Someone who understands export paperwork', '', 'A good maths teacher'][i] || '', prepared: true, main: '', diet: i === 4 ? 'Peanuts' : '', moved_from: null, mission: null, arrived_at: null, later_topic: ['Money between friends', 'Starting again at forty', 'Raising children in Lagos'][i % 3], ask_read: false, started_at: '2027-02-22T10:00:00Z' })
  T.payments.push({ id: 'yy' + i, organiser_id: ORG, booking_id: 'bb' + i, amount_kobo: 4500000, fee_kobo: 0, reference: 'n2e-p' + i, status: 'paid', paid_at: '2027-02-22T10:00:00Z' })
})
const DEFAULTS = {
  people: () => ({ email: '', work: '', story: '', help: '', meet: '', area: '', came_through: '', note: '', attended: [], no_invites: false, asked_at: null, status: 'waitlist', token: 'practice-page-' + ++n + '-xxxx' }),
  passes: () => ({ invited_by: null, line: '', answer: '', later_id: null, sent_at: null }),
  bookings: () => ({ share: '', topic: '', ask: '', prepared: false, moved_from: null, mission: null, arrived_at: null, later_topic: '', main: '', diet: '', ask_read: false }),
  promises: () => ({ progress: null }), coffees: () => ({ date: null, at_time: '', place: '' }), coffee_people: () => ({ answer: '' }), posts: () => ({ posted_at: null, replies: null }),
  headings: () => ({ votes: null, created_at: String(++n) }), topics: () => ({ person_id: null, booking_id: null, heading_id: null, created_at: String(++n) }), editions: () => ({ stage: '', table_topics: [], kit: {}, item_no: 0, reveal: false, asking: null, run: STYLES.theme.run, notice: '', links: {}, timer_ends_at: null, stage_at: null, screen_key: 'practice-' + ++n }), payments: () => ({ paid_at: null }),
}
const fits = w => r => Object.entries(w).every(([k, v]) => r[k] === v)
export const store = {
  async all(t, w) { return structuredClone(T[t].filter(fits(w))) },
  async add(t, row) { const r = { id: 'n' + ++n, ...(DEFAULTS[t]?.() || {}), ...row }; T[t].push(r); return structuredClone(r) },
  async set(t, w, patch) { const rows = T[t].filter(fits(w)); rows.forEach(r => Object.assign(r, patch)); return structuredClone(rows) },
  async drop(t, w) {
    const gone = T[t].filter(fits(w)).map(r => r.id); T[t] = T[t].filter(r => !gone.includes(r.id))
    if (t === 'coffees') T.coffee_people = T.coffee_people.filter(r => !gone.includes(r.coffee_id))
  },
}
export const phone = normPhone
let today = '2027-02-23'
export const setToday = d => {
  if (d === today) return
  today = d
  // On the day itself, nine of the ten are already in when you arrive
  if (d === '2027-03-28' && !T.editions[0].stage) { T.editions[0].stage = 'doors'; T.bookings.filter(b => b.id.startsWith('bb') && b.id !== 'bb9').forEach(b => { b.arrived_at = d + 'T15:10:00Z' }) }
}
export const getToday = () => today
export const env = () => ({
  today, now: today + 'T10:00:00.000Z', clock: new Date().toISOString(), phone, code: () => String(++n),
  pay: {
    async start(p) { T.pretend = { ...T.pretend, [p.reference]: p.amount }; return 'practice' },
    async check(r) { return { ok: true, amount: T.pretend[r] } },
  },
})
