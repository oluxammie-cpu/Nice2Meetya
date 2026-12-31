// The practice copy: made-up people, pretend payments, nothing saved or sent.
// It runs the same booking rules as the real site, on data held in memory.
const reunion = [{ label: 'The Reunion', date: '2026-12-29' }], june = [{ label: 'Edition VIII', date: '2026-06-27' }]
export const ORG = 'org'
let n = 100
const P = (id, name, status, work, area, extra = {}) => ({ id: 'p' + id, organiser_id: ORG, name, phone: '23480100000' + id, email: '', status, work, help: '', meet: '', area, came_through: '', note: '', attended: [], no_invites: false, token: 'practice-page-' + name.split(' ')[0].toLowerCase(), ...extra })
const terms = { price_kobo: 4500000, deposit_kobo: 1000000, half_days: 14, move_days: 7, full_days: 2 }
const E = (id, title, date, extra = {}) => ({ id, organiser_id: ORG, title, theme: '', date, doors: '4pm', dinner: '7pm', venue: 'The Sojourner by Genesis, Ikeja GRA', ...terms, seats: 20, guests_each: 1, opens_members: null, opens_waitlist: null, status: 'open', ...extra })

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
    E('e1', 'Easter edition', '2027-03-28', { guests_each: 2, opens_members: '2027-02-22', opens_waitlist: '2027-03-08' }),
    E('e2', 'June edition', '2027-06-12', { venue: '' }), E('e3', 'October edition', '2027-10-01'),
  ],
  passes: [
    { id: 'x1', organiser_id: ORG, edition_id: 'e1', person_id: 'p02', invited_by: null, line: '', answer: '', later_id: null, sent_at: '2027-02-22T09:00:00Z' },
    { id: 'x2', organiser_id: ORG, edition_id: 'e1', person_id: 'p04', invited_by: null, line: '', answer: 'later', later_id: 'e2', sent_at: '2027-02-22T09:00:00Z' },
    { id: 'x3', organiser_id: ORG, edition_id: 'e1', person_id: 'p05', invited_by: 'p01', line: "I thought of you because you've been asking who can help with the school. She'll be at this table.", answer: '', later_id: null, sent_at: '2027-02-23T09:00:00Z' },
  ],
  bookings: [{ id: 'b1', organiser_id: ORG, edition_id: 'e1', person_id: 'p02', status: 'reserved', ...terms, share: 'all', topic: 'Partners and money in business', ask: 'A good structural engineer', prepared: true, moved_from: null, started_at: '2027-02-22T10:00:00Z' }],
  payments: [{ id: 'y1', organiser_id: ORG, booking_id: 'b1', amount_kobo: 1000000, fee_kobo: 25400, reference: 'n2e-practice', status: 'paid', paid_at: '2027-02-22T10:00:00Z' }],
  messages: [
    { id: 'm1', title: 'Are you still interested?', body: "Hi {first name}, it's Sam from Nice2Meetya! You asked about joining us a while back and I haven't forgotten. Our next evening is on Easter Sunday, 28 March; are you still interested? If you are, let me know a good time and I'll give you a quick call.", updated_at: '2026-12-31T10:00:00Z' },
    { id: 'm2', title: 'The 2027 dates', body: "Hi {first name}, happy new year!\n\nNice2Meetya! holds on 28 March, 12 June, 1 October and 28 December this year. Please put them in your calendar now; seats for March open on 22 February and you'll hear before anyone else.\n\nSam", updated_at: '2026-12-31T09:00:00Z' },
  ],
  sends: [],
}
const DEFAULTS = {
  people: () => ({ email: '', work: '', help: '', meet: '', area: '', came_through: '', note: '', attended: [], no_invites: false, status: 'waitlist', token: 'practice-page-' + ++n + '-xxxx' }),
  passes: () => ({ invited_by: null, line: '', answer: '', later_id: null, sent_at: null }),
  bookings: () => ({ share: '', topic: '', ask: '', prepared: false, moved_from: null }), payments: () => ({ paid_at: null }),
}
const fits = w => r => Object.entries(w).every(([k, v]) => r[k] === v)
export const store = {
  async all(t, w) { return structuredClone(T[t].filter(fits(w))) },
  async add(t, row) { const r = { id: 'n' + ++n, ...(DEFAULTS[t]?.() || {}), ...row }; T[t].push(r); return structuredClone(r) },
  async set(t, w, patch) { const rows = T[t].filter(fits(w)); rows.forEach(r => Object.assign(r, patch)); return structuredClone(rows) },
}
export const phone = v => { const d = String(v || '').replace(/\D/g, ''); return d.startsWith('0') && d.length === 11 ? '234' + d.slice(1) : d.length >= 12 ? d : null }
let today = '2027-02-23'
export const setToday = d => { today = d }
export const getToday = () => today
export const env = () => ({
  today, now: today + 'T10:00:00.000Z', phone, code: () => String(++n),
  pay: {
    async start(p) { T.pretend = { ...T.pretend, [p.reference]: p.amount }; return 'practice' },
    async check(r) { return { ok: true, amount: T.pretend[r] } },
  },
})
