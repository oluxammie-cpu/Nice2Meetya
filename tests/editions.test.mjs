// Runs the real booking rules against the real database plan, in memory: npm test
import { PGlite } from '@electric-sql/pglite'
import { build } from 'esbuild'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const out = await build({ entryPoints: ['supabase/functions/_shared/editions_core.ts'], bundle: true, format: 'esm', write: false })
const C = await import('data:text/javascript;base64,' + Buffer.from(out.outputFiles[0].text).toString('base64'))
const db = new PGlite(), mig = f => fs.readFileSync('supabase/migrations/' + f, 'utf8')
await db.exec(`create role anon; create role authenticated; create role service_role;
create table hosts(email text primary key, name text not null, created_at timestamptz default now()); insert into hosts values ('sam@x','Sam');`)
await db.exec(mig('20261104000000_edition_registration.sql'))
await db.exec(`insert into alumni(name,phone) values ('Bayo Martins','2348010000001'),('Kemi Lawal','2348010000002')`)
for (const f of ['20270101_people_and_messages.sql', '20270102_editions_and_bookings.sql', '20270102_editions_and_bookings.sql', '20270103_evening_and_year.sql', '20270103_evening_and_year.sql', '20270104_stories.sql', '20270104_stories.sql', '20270105_short_links.sql', '20270105_short_links.sql', '20270106_practice.sql', '20270106_practice.sql', '20270107_news_posts.sql', '20270108_crew.sql', '20270108_crew.sql', '20270109_numbers.sql', '20270109_numbers.sql', '20270110_abroad.sql', '20270110_abroad.sql']) await db.exec(mig(f))

const fix = r => { for (const k in r) if (r[k] instanceof Date) r[k] = k === 'date' || k.startsWith('opens_') ? r[k].toISOString().slice(0, 10) : r[k].toISOString(); return r }
const cond = (w, n = 0) => Object.keys(w).map((k, i) => `"${k}"=$${i + 1 + n}`).join(' and ') || 'true'
const store = {
  all: async (t, w) => (await db.query(`select * from ${t} where ${cond(w)}`, Object.values(w))).rows.map(fix),
  add: async (t, r) => fix((await db.query(`insert into ${t}(${Object.keys(r).map(k => `"${k}"`)}) values(${Object.keys(r).map((_, i) => '$' + (i + 1))}) returning *`, Object.values(r))).rows[0]),
  set: async (t, w, p) => (await db.query(`update ${t} set ${Object.keys(p).map((k, i) => `"${k}"=$${i + 1}`)} where ${cond(w, Object.keys(p).length)} returning *`, [...Object.values(p), ...Object.values(w)])).rows.map(fix),
}
store.drop = async (t, w) => { await db.query(`delete from ${t} where ${cond(w)}`, Object.values(w)) }
const raw = { add: store.add, set: store.set }, flat = r => Object.fromEntries(Object.entries(r).map(([k, v]) => [k, Array.isArray(v) ? JSON.stringify(v) : v]))
store.add = (t, r) => raw.add(t, flat(r)); store.set = (t, w, p) => raw.set(t, w, flat(p))
let n = 0, paidAt = {}, bad = new Set()
const env = { today: '2027-02-22', get now() { return env.today + 'T10:00:00.000Z' }, phone: v => C.normPhone(v), code: k => 'c'.repeat(k - 4) + String(++n).padStart(4, '0'),
  pay: { start: async p => { paidAt[p.reference] = p.amount; return 'url' }, check: async r => ({ ok: !bad.has(r), amount: paidAt[r] }) } }
const org = (await store.all('organisers', {}))[0].id, host = b => C.hostAction(store, org, b, env)
const who = async name => (await store.all('people', { name }))[0]
const go = (p, action, x = {}) => C.guestAction(store, { token: p.token, action, ...x }, env)
const pay = async (p, naira, email = 'a@x.com') => { const r = await go(p, 'pay', { amount_kobo: naira * 100, email }); return go(p, 'check', { reference: r.reference }) }
const no = (f, re) => assert.rejects(f, e => { assert.match(e.message, re); return true })
const T = []; const test = (name, f) => T.push([name, f])

let easter, june, bayo, kemi, tolu
test('the host opens an edition', async () => {
  let o = await host({ action: 'overview' }); [easter, june] = o.editions; june.venue = 'An island venue'; assert.equal(o.editions.length, 3)
  await host({ action: 'save_edition', edition: { ...easter, status: 'open', seats: 3 } }); await host({ action: 'save_edition', edition: { ...june, status: 'open' } })
  await no(() => host({ action: 'save_edition', edition: { ...easter, half_days: 1 } }), /out of order/)
  await no(() => host({ action: 'save_edition', edition: { ...easter, deposit_kobo: 9e6 } }), /more than the price/)
  bayo = await who('Bayo Martins'); kemi = await who('Kemi Lawal')
})
test('a bad link opens nothing', async () => { for (const t of ['', 'x', 'a'.repeat(64), undefined]) await no(() => go({ token: t }, 'load'), /one of ours/) })
test('seats open to members on their day', async () => {
  env.today = '2027-02-21'; const v = await go(bayo, 'load'); assert.equal(v.opens, '2027-02-22'); await no(() => pay(bayo, 10000), /Seats open/); await no(() => go(bayo, 'give', { name: 'T', phone: '08020000001', line: 'x' }), /Seats open/); env.today = '2027-02-22'
  await host({ action: 'save_edition', edition: { ...easter, status: 'open', seats: 3, opens_members: '' } }); assert.equal((await go(bayo, 'load')).opens, 'soon'); await no(() => pay(bayo, 10000), /open yet/); await host({ action: 'save_edition', edition: { ...easter, status: 'open', seats: 3 } })
})
test('₦10,000 reserves a seat, and no less', async () => {
  await no(() => pay(bayo, 9999), /least/); await no(() => pay(bayo, 45001), /more than/); await no(() => pay(bayo, NaN), /least/); await no(() => pay(bayo, 10000, 'nope'), /email/)
  const v = await pay(bayo, 10000); assert.equal(v.payment, 'paid'); assert.equal(v.booking.paid, 1000000); assert.equal(v.booking.left, 3500000); assert.equal(v.booking.due, '2027-03-14'); assert.equal(v.booking.owes, 1500000)
})
test('a payment counts once, however often it is checked', async () => {
  const ref = Object.keys(paidAt)[0]; await Promise.all([1, 2, 3].map(() => C.settle(store, ref, env))); assert.equal((await go(bayo, 'load')).booking.paid, 1000000)
})
test('a failed or wrong-sized payment reserves nothing', async () => {
  let r = await go(kemi, 'pay', { amount_kobo: 1e6, email: 'k@x.com' }); bad.add(r.reference); assert.equal((await go(kemi, 'check', { reference: r.reference })).payment, 'pending'); assert.equal((await go(kemi, 'load')).booking, null)
  bad.clear(); paidAt[r.reference] = 5; assert.equal((await go(kemi, 'check', { reference: r.reference })).payment, 'mismatch'); assert.equal((await go(kemi, 'load')).booking, null)
  assert.equal((await go(bayo, 'check', { reference: r.reference })).payment, 'unknown')
})
test('a member gives one seat, in their own words', async () => {
  await no(() => go(bayo, 'give', { name: 'Tolu', phone: '08020000001', line: ' ' }), /why/); await no(() => go(bayo, 'give', { name: 'Me', phone: '08010000001', line: 'x' }), /own number/); await no(() => go(bayo, 'give', { name: 'Kemi', phone: '08010000002', line: 'x' }), /already know/)
  const g = (await go(bayo, 'give', { name: 'Tolu Bankole', phone: '08020000001', line: 'I thought of you because you ask good questions.' })).gave; tolu = await who('Tolu Bankole'); assert.equal(g.token, tolu.token)
  await no(() => go(bayo, 'give', { name: 'Z', phone: '08020000002', line: 'x' }), /invited everyone/)
  const v = await go(tolu, 'load'); assert.equal(v.from.name, 'Bayo Martins'); assert.equal(v.give, null); assert.equal(v.member, false)
})
test('rules booked under are kept when the edition changes', async () => {
  const o = await host({ action: 'save_edition', edition: { ...easter, status: 'open', seats: 3, price_kobo: 5200000, date: '2027-03-29' } }); assert.equal(o.moved, 1)
  const v = await go(bayo, 'load'); assert.equal(v.edition.price, 4500000); assert.equal(v.deadlines.half, '2027-03-15'); assert.equal((await go(tolu, 'load')).edition.price, 5200000)
  await host({ action: 'save_edition', edition: { ...easter, status: 'open', seats: 3 } })
})
test('late bookings pay more to reserve', async () => {
  env.today = '2027-03-13'; assert.equal((await go(tolu, 'load')).least, 1000000); env.today = '2027-03-14'; assert.equal((await go(tolu, 'load')).least, 2500000); env.today = '2027-03-21'; assert.equal((await go(tolu, 'load')).least, 4500000)
})
test('someone behind is asked for the half they owe, then everything', async () => {
  env.today = '2027-03-15'; let v = await go(bayo, 'load'); assert.equal(v.booking.late, true); assert.equal(v.least, 1500000); env.today = '2027-03-26'; v = await go(bayo, 'load'); assert.equal(v.least, 3500000); env.today = '2027-02-22'
})
test('answers need a choice about what others can see', async () => {
  await no(() => go(bayo, 'answers', { work: 'Logistics' }), /Choose/); const v = await go(bayo, 'answers', { work: 'Logistics', help: 'Trucks', meet: 'Writers', share: 'work' }); assert.equal(v.booking.answered, true); assert.equal((await who('Bayo Martins')).meet, 'Writers')
  assert.equal((await go(bayo, 'prepare', { topic: '', ask: '' })).booking.prepared, true); await no(() => go(tolu, 'prepare', { topic: 'x' }), /reserved yet/)
})
test('not this time, then a change of mind', async () => {
  let v = await go(tolu, 'not_now', { answer: june.id }); assert.equal(v.edition, null); assert.equal((await store.all('passes', { person_id: tolu.id }))[0].later_id, june.id)
  v = await go(tolu, 'come_back'); assert.equal(v.edition.date, '2027-03-28'); v = await go(tolu, 'not_now', { answer: 'stop' }); assert.equal(v.stopped, true); await no(() => pay(tolu, 10000), /no seat/); await go(tolu, 'come_back')
  await no(() => go(bayo, 'not_now', { answer: 'unsure' }), /come up/)
})
test('money moves once, before the last day', async () => {
  env.today = '2027-03-22'; await no(() => go(bayo, 'move', { edition_id: june.id }), /last day/); env.today = '2027-03-21'
  const v = await go(bayo, 'move', { edition_id: june.id }); assert.equal(v.edition.date, '2027-06-12'); assert.equal(v.booking.paid, 1000000); assert.equal(v.booking.canMove, false); await no(() => go(bayo, 'move', { edition_id: easter.id }), /once already|still to come/); env.today = '2027-02-22'
})
test('a seat passed to a friend keeps its money and forgets the first person', async () => {
  let v = await pay(tolu, 45000); assert.equal(v.booking.left, 0); await go(tolu, 'answers', { share: 'all' }); await no(() => pay(tolu, 10000), /in full/)
  const r = await go(tolu, 'pass_on', { name: 'Ada Okoro', phone: '08020000003' }); assert.equal(r.booking, null); const ada = await who('Ada Okoro'); v = await go(ada, 'load'); assert.equal(v.booking.paid, 4500000); assert.equal(v.booking.answered, false)
})
test('someone already known is never handed over by phone number', async () => { await store.set('people', { name: 'Kemi Lawal' }, { status: 'invited' }); const r = await pay(tolu, 45000) && await go(tolu, 'pass_on', { name: 'K', phone: '08010000002' }); assert.equal(r.gave.token, null) })
test('a full room takes no more', async () => {
  await host({ action: 'save_edition', edition: { ...easter, status: 'open', seats: 2 } }); assert.equal((await go(tolu, 'load')).full, true); await no(() => pay(tolu, 45000), /taken/); await host({ action: 'save_edition', edition: { ...easter, status: 'open', seats: 5 } })
})
test('letting a seat go keeps the money, and a payment still in flight brings them back', async () => {
  const r = await go(tolu, 'pay', { amount_kobo: 1e6, email: 't@x.com' }); await go(tolu, 'check', { reference: r.reference }); const r2 = await go(tolu, 'pay', { amount_kobo: 2e6 })
  const bk = (await store.all('bookings', { person_id: tolu.id })).find(b => b.status === 'reserved'); await host({ action: 'release', booking_id: bk.id }); assert.equal((await go(tolu, 'load')).booking, null)
  await C.settle(store, r2.reference, env); assert.equal((await go(tolu, 'load')).booking.paid, 3e6); const r3 = await go(tolu, 'pay', { amount_kobo: 15e5 }); await host({ action: 'move', booking_id: bk.id, edition_id: june.id }); await C.settle(store, r3.reference, env); assert.equal((await go(tolu, 'load')).booking.paid, 45e5)
})

// A whole evening, from the door to the coffee
let ev, room = [], late
const seatsAt = async round => (await store.all('seats', { edition_id: ev.id, round })), load = p => go(p, 'load')
test('a room of fourteen is drawn without strangers left alone', async () => {
  await store.set('editions', {}, { status: 'closed' })
  ev = await store.add('editions', { organiser_id: org, theme: 'Momentum', date: '2027-08-01', status: 'open', table_topics: ['Money', 'Children', 'Work'] })
  for (let i = 0; i < 16; i++) {
    const p = await store.add('people', { organiser_id: org, name: `Guest${i} X`, phone: '2349' + String(i).padStart(9, '0'), status: i < 8 ? 'attended' : 'invited', work: 'W' + i, area: i % 2 ? 'Island' : 'Mainland' })
    await store.add('bookings', { organiser_id: org, edition_id: ev.id, person_id: p.id, status: 'reserved', price_kobo: 100, deposit_kobo: 100, half_days: 14, move_days: 7, full_days: 2, share: ['all', 'work', 'none', ''][i % 4] }); room.push(p)
  }
  await store.add('passes', { organiser_id: org, edition_id: ev.id, person_id: room[8].id, invited_by: room[0].id, line: 'x' })
  env.today = '2027-07-31'; assert.equal((await load(room[0])).tonight, null); await no(() => go(room[0], 'here'), /no evening/)
  env.today = '2027-08-01'; assert.equal((await load(room[0])).tonight.here, false)
  await no(() => host({ action: 'draw', edition_id: ev.id, round: 1 }), /at least four/)
  for (const p of room.slice(0, 14)) await go(p, 'here')
  await go(room[0], 'later_topic', { topic: 'Money' }); await go(room[1], 'later_topic', { topic: 'Nonsense' }); assert.equal((await load(room[1])).tonight.later, '')
  await host({ action: 'draw', edition_id: ev.id, round: 1 })
  const x = await seatsAt(1), sizes = Object.values(Object.groupBy(x, y => y.table_no)).map(y => y.length); assert.equal(x.length, 14); assert.equal(sizes.length, 3); assert.ok(Math.min(...sizes) >= 4)
  const at = p => x.find(y => y.person_id === p.id).table_no; assert.equal(at(room[0]), at(room[8])); assert.deepEqual((await load(room[0])).tonight.introduce, ['Guest8']); assert.deepEqual((await load(room[8])).tonight.introduce, [])
})
test('someone late takes a spare seat at the smallest table', async () => { late = room[14]; const v = await go(late, 'here'); assert.ok(v.tonight.table.no); assert.equal((await seatsAt(1)).length, 15); await go(late, 'here'); assert.equal((await seatsAt(1)).length, 15)
  const sizes = Object.values(Object.groupBy(await seatsAt(1), y => y.table_no)).map(y => y.length); assert.deepEqual(sizes, [5, 5, 5]) })
test('the second table goes by topic and parts a guest from who brought them', async () => {
  await host({ action: 'draw', edition_id: ev.id, round: 2 }); const x = await seatsAt(2), at = p => x.find(y => y.person_id === p.id).table_no
  assert.equal(at(room[0]), 1); assert.notEqual(at(room[8]), 1); assert.equal((await load(room[0])).tonight.table.topic, 'Money')
  const y = await seatsAt(1), k = (z, a, b) => z.find(s => s.person_id === a.id).table_no === z.find(s => s.person_id === b.id).table_no; let twice = 0
  for (let i = 0; i < 15; i++) for (let j = i + 1; j < 15; j++) if (k(x, room[i], room[j]) && k(y, room[i], room[j])) twice++; assert.ok(twice <= 9, 'pairs together twice: ' + twice)
})
test('the closing question is private, limited and only for those in the room', async () => {
  await no(() => go(room[0], 'more_time', { people: [room[1].id] }), /isn't open/); await host({ action: 'stage', edition_id: ev.id, stage: 'dinner' }); await host({ action: 'stage', edition_id: ev.id, stage: 'closing' })
  assert.equal((await load(room[0])).tonight.room.length, 14); await no(() => go(room[15], 'more_time', { people: [] }), /isn't open/)
  await go(room[0], 'more_time', { people: [room[0].id, room[15].id, room[1].id, room[2].id, room[3].id, room[4].id] }); await go(room[1], 'more_time', { people: [] })
  assert.equal((await store.all('wishes', { person_id: room[0].id })).length, 3); assert.equal((await load(room[1])).tonight.answered, true)
  const o = await host({ action: 'overview' }); assert.equal(o.answered[ev.id], 2); assert.ok(!('wishes' in o) && !('bonds' in o))
})
test('ending it makes members and shows only what each person agreed to', async () => {
  assert.equal((await load(room[0])).met.length, 0); await host({ action: 'end', edition_id: ev.id }); await host({ action: 'end', edition_id: ev.id })
  const p = await who('Guest9 X'); assert.equal(p.status, 'attended'); assert.deepEqual(p.attended, [{ label: 'Momentum', date: '2027-08-01' }]); assert.equal((await who('Guest15 X')).status, 'invited')
  const seats = await store.all('seats', { edition_id: ev.id })
  for (const [i, g] of room.slice(0, 15).entries()) { const v = await load(g); assert.equal(v.tonight, null)
    const sat = new Set(seats.filter(a => seats.some(b => b.person_id === g.id && b.round === a.round && b.table_no === a.table_no) && a.person_id !== g.id).map(a => a.person_id))
    assert.equal(v.met.length, [...sat].filter(id => room.findIndex(r => r.id === id) % 4 < 2).length, 'guest ' + i)
    for (const m of v.met) { const j = room.findIndex(r => r.id === m.id); assert.ok(j % 4 < 2); assert.equal(!!m.phone, j % 4 === 0) } }
})
test('what came of it counts, without names', async () => { const m = (await load(room[0])).met[0]; await go(room[0], 'came_of_it', { other_id: m.id, what: 'advice' }); await go(room[0], 'came_of_it', { other_id: m.id, what: 'business' }); await no(() => go(room[0], 'came_of_it', { other_id: room[15].id, what: 'touch' }), /sat with/); assert.deepEqual((await host({ action: 'overview' })).kept, { business: 1 }) })
test('coffee groups show only once a day and place are set', async () => {
  let o = await host({ action: 'coffee_suggest', edition_id: ev.id }); assert.equal(o.coffees.length, 3); assert.equal(o.cups.length, 15); const c = o.coffees[0], mine = o.cups.filter(x => x.coffee_id === c.id), p = room.find(r => r.id === mine[0].person_id)
  assert.equal((await load(p)).coffee, null); await host({ action: 'coffee_save', id: c.id, date: '2027-08-14', at_time: '4pm', place: 'Cafe' }); assert.equal((await load(p)).coffee.place, 'Cafe')
  await go(p, 'coffee', { id: c.id, answer: 'yes' }); await host({ action: 'coffee_save', id: c.id, date: '2027-08-21', at_time: '4pm', place: 'Cafe' }); assert.equal((await load(p)).coffee.answer, '')
  await no(() => host({ action: 'coffee_suggest', edition_id: ev.id }), /already set/); await no(() => go(room[15], 'coffee', { id: c.id, answer: 'yes' }), /isn't yours/)
})
test('the after-room gets four Thursdays, each a different kind', async () => { let o = await host({ action: 'posts_ready' }); o = await host({ action: 'posts_ready' }); assert.equal(o.posts.length, 4); assert.equal(new Set(o.posts.map(p => p.kind)).size, 4); assert.ok(o.posts.every(p => new Date(p.date).getUTCDay() === 4)) })
test('members vote on themes, and the winner fills in the evening', async () => {
  await go(room[0], 'suggest', { words: 'Leaving' }); await no(() => go(room[15], 'suggest', { words: 'x' }), /first evening/); let o = await host({ action: 'overview' }); assert.ok(o.topics.some(t => t.words === 'Leaving' && !t.booking_id))
  await no(() => host({ action: 'ballot', names: ['Luck', 'Luck'] }), /at least two/); await host({ action: 'ballot', names: ['Luck', 'Help', 'Risk'] }); o = await host({ action: 'ballot', names: ['Luck', 'Help', 'Loyalty'] })
  const on = () => o.headings.filter(h => h.votes != null), g = n => o.headings.find(x => x.name === n).id; assert.deepEqual(on().map(h => h.name).sort(), ['Help', 'Loyalty', 'Luck'])
  o = await host({ action: 'votes', id: g('Luck'), votes: '9' }); assert.equal(on().find(h => h.name === 'Luck').votes, 9)
  const e = await store.add('editions', { organiser_id: org, date: '2027-10-01', status: 'open', kit: { notes: { doors: 'Playlist' } } }); o = await host({ action: 'use_theme', edition_id: e.id, theme: 'Luck', about: 'How much?', kit: { first: 'Q1', pairs: [['Grace', 'Grind']], spies: [] } })
  const now = o.editions.find(x => x.id === e.id); assert.equal(now.theme, 'Luck'); assert.equal(now.kit.first, 'Q1'); assert.equal(now.kit.notes.doors, 'Playlist'); assert.deepEqual(now.table_topics, []); assert.equal(on().length, 0)
})
test('the calendar works itself out and keeps changes', async () => {
  const out = await build({ entryPoints: ['supabase/functions/_shared/calendar.ts'], bundle: true, format: 'esm', write: false }), { calendar } = await import('data:text/javascript;base64,' + Buffer.from(out.outputFiles[0].text).toString('base64'))
  let o = await host({ action: 'overview' }); const e = o.editions.find(x => x.theme === 'Luck'), k = 'theme:' + e.id; assert.ok(!calendar(o).some(x => x.key === 'topics:' + e.id)); assert.equal(calendar(o).find(x => x.key === 'move:' + e.id).date, '2027-09-24')
  o = await host({ action: 'plan_save', key: k, date: '2027-07-20', done: true }); const x = calendar(o).find(x => x.key === k); assert.equal(x.date, '2027-07-20'); assert.equal(x.done, true)
  o = await host({ action: 'plan_save', title: 'Call Ada', date: '2027-08-03' }); assert.ok(calendar(o).some(x => x.title === 'Call Ada')); await no(() => host({ action: 'plan_save', title: 'x', date: 'soon' }), /Choose a date/)
})

// The same night from one console
test('questions, pairs, missions and the screen all follow the one console', async () => {
  const e = await store.add('editions', { organiser_id: org, theme: 'Friction', date: '2027-11-06', status: 'open' }), gs = room.slice(0, 6); env.today = '2027-11-06'
  for (const p of gs) await store.add('bookings', { organiser_id: org, edition_id: e.id, person_id: p.id, status: 'reserved', price_kobo: 100, deposit_kobo: 100, half_days: 14, move_days: 7, full_days: 2, share: 'all' })
  const act = (action, x = {}) => host({ action, edition_id: e.id, ...x }), shown = () => C.guestAction(store, { action: 'screen', key: e.screen_key }, env)
  await no(() => act('missions'), /spy missions first/); await no(() => act('stage', { stage: 'pairs' }), /pairs first/); await no(() => act('stage', { stage: 'tables' }), /haven't been drawn/)
  let o = await act('kit', { kit: { first: 'Why?', second: 'And?', pairs: [['A', 'B'], ['C', ''], ['D', 'E']], spies: [{ title: 'One', brief: 'x' }, { title: 'Two', brief: 'y' }, { title: '', brief: 'z' }] } }); const k = o.editions.find(x => x.id === e.id).kit; assert.equal(k.pairs.length, 2); assert.equal(k.spies.length, 2)
  for (const p of gs) await go(p, 'here'); await act('missions'); await act('missions')
  const spies = async () => (await store.all('bookings', { edition_id: e.id })).filter(b => b.mission != null); let m = await spies(); assert.equal(m.length, 2)
  const spy = gs.find(g => g.id === m[0].person_id), plain = gs.find(g => !m.some(b => b.person_id === g.id)); assert.ok((await load(spy)).tonight.spy.title); assert.equal((await load(plain)).tonight.spy, null)
  await go(spy, 'pass_mission'); m = await spies(); assert.equal(m.length, 2); assert.ok(!m.some(b => b.person_id === spy.id))
  await act('notice', { notice: 'Move in' }); assert.equal((await shown()).notice, 'Move in'); await act('draw', { round: 1 }); let v = await shown(); assert.equal(v.question, 'Why?'); assert.equal(v.notice, ''); assert.equal(v.tables.flatMap(t => t.people).length, 6); assert.equal((await load(gs[0])).tonight.question, 'Why?')
  await act('stage', { stage: 'pairs' }); await act('item', { no: 1 }); await act('item', { no: 9 }); assert.deepEqual((await shown()).ask.options, ['D', 'E']); await act('stage', { stage: 'tables' }); assert.equal((await shown()).stage, 'tables')
  v = JSON.stringify(await shown()); assert.ok(!/token|phone|mission|@/.test(v)); for (const key of ['', undefined, 'x'.repeat(32)]) await no(() => C.guestAction(store, { action: 'screen', key }, env), /one of ours/)
  await store.drop('seats', { edition_id: e.id }); await act('stage', { stage: 'dinner' }); await act('end'); assert.equal((await store.all('seats', { edition_id: e.id })).length, 6); assert.match((await shown()).stage, /done/)
})
test('playlist, countdown and after-room reach the right places', async () => {
  env.today = '2027-12-04'; const e = await store.add('editions', { organiser_id: org, date: '2027-12-04', status: 'open' }), p = room[0], act = (action, x = {}) => host({ action, edition_id: e.id, ...x }), shown = () => C.guestAction(store, { action: 'screen', key: e.screen_key }, env)
  await store.add('bookings', { organiser_id: org, edition_id: e.id, person_id: p.id, status: 'reserved', price_kobo: 100, deposit_kobo: 100, half_days: 14, move_days: 7, full_days: 2, share: 'all' }); await go(p, 'here')
  for (const bad of ['javascript:alert(1)', 'http://x.com', 'https://x.com/"><b>', 'my playlist']) await no(() => act('links', { links: { playlist: bad } }), /doesn't look right/)
  await act('links', { links: { afterroom: 'https://chat.whatsapp.com/x', playlist: 'p.com/list', other: 'https://no.com' } }); let v = await shown(); assert.ok(!JSON.stringify(v).includes('p.com'))
  await act('timer', { minutes: 10 }); assert.equal(new Date((await shown()).ends).toISOString(), '2027-12-04T10:10:00.000Z'); await act('kit', { kit: { notes: { doors: 'Low music', bad: 'x' } } })
  let o = await act('stage', { stage: 'closing' }); assert.deepEqual(o.editions.find(x => x.id === e.id).kit.notes, { doors: 'Low music' }); v = await load(p); assert.equal(v.tonight.afterroom, 'https://chat.whatsapp.com/x'); assert.equal((await shown()).ends, null); assert.ok(!JSON.stringify(v).includes('Low music'))
})
test('one number, however it is typed, is one person', async () => {
  for (const v of ['08031234567', '+234 803 123 4567', '+234 (0)803 123 4567', '2340803 1234567', '00234 8031234567', '8031234567', '0803-123-4567']) assert.equal(C.normPhone(v), '2348031234567', v)
  assert.equal(C.normPhone('+44 7700 900123'), '447700900123'); for (const v of ['', '0803', '23480312', 'abc', '234803123456789']) assert.equal(C.normPhone(v), null, v)
  const n = async () => (await store.all('people', { organiser_id: org })).length, before = await n(), ask = x => C.guestAction(store, { action: 'ask_in', ...x }, env)
  const known = await ask({ name: 'B. Martins', phone: '+234 (0)801 000 0001' }); assert.equal(await n(), before); const b = await store.all('people', { phone: '2348010000001' }); assert.equal(b[0].name, 'Bayo Martins'); assert.ok(b[0].asked_at)
  const fresh = await ask({ name: 'New Person', phone: '0809 111 2222', work: 'Baker', through: 'Bayo' }); assert.equal(await n(), before + 1); assert.deepEqual(known, fresh); await ask({ name: 'Again', phone: '2348091112222' }); assert.equal(await n(), before + 1)
  await ask({ name: 'Robot', phone: '08099998888', website: 'x' }); assert.equal(await n(), before + 1); await no(() => ask({ name: 'x', phone: '12' }), /look right/)
})
test('the Reunion runs from the same page: stories, moments, words, toast and private commitments', async () => {
  env.today = '2027-12-28'; const e = await store.add('editions', { organiser_id: org, date: '2027-12-28', status: 'open', theme: 'The Reunion' }), gs = room.slice(0, 5), act = (action, x = {}) => host({ action, edition_id: e.id, ...x }), shown = () => C.guestAction(store, { action: 'screen', key: e.screen_key }, env)
  for (const p of gs) { await store.add('bookings', { organiser_id: org, edition_id: e.id, person_id: p.id, status: 'reserved', price_kobo: 100, deposit_kobo: 100, half_days: 14, move_days: 7, full_days: 2, share: 'all' }) }
  let o = await act('run', { run: ['dinner', 'moments', 'nonsense', 'moments', 'stories', 'word', 'promise', 'closing', 'doors', 'toast'] }); assert.deepEqual(o.editions.find(x => x.id === e.id).run, ['doors', 'dinner', 'moments', 'stories', 'word', 'promise', 'toast', 'closing'])
  const each = async () => (await store.all('editions', { id: e.id }))[0].guests_each; assert.equal(await each(), 1); await act('run', { run: ['moments', 'dinner', 'stories', 'fishbowl', 'toast', 'promise'] }); assert.equal(await each(), 2); await act('run', { run: ['dinner', 'moments', 'stories', 'word', 'promise', 'toast'] }); assert.equal(await each(), 1)
  await act('kit', { kit: { story: 'Tell us', word: 'Your year', promise: 'I will', toast: 'To us', moments: [{ kind: 'side', h: 'H1', q: 'Q1', a: 'Yes', b: 'No' }, { kind: 'guess', h: 'H2', q: 'Q2', ask: 'How many?', answer: '2,000', show: '2 billion', note: 'secret note' }, { kind: 'side', h: 'broken' }] } })
  for (const p of gs) await go(p, 'here'); await go(gs[0], 'answer', { key: 'story', value: 'I moved house twice' }); let v = await go(gs[0], 'answer', { key: 'story', value: 'I moved house' }); assert.equal(v.tonight.ask.mine, 'I moved house'); await go(gs[1], 'answer', { key: 'story', value: 'I sold a car' })
  o = await act('stage', { stage: 'moments' }); assert.equal(o.live.stories.length, 2); assert.ok(!JSON.stringify(o.live).includes(gs[0].id)); await no(() => go(gs[0], 'answer', { key: 'story', value: 'late' }), /closed/)
  await go(gs[0], 'answer', { key: 'moment-0', value: '0' }); await go(gs[1], 'answer', { key: 'moment-0', value: '1' }); await go(gs[1], 'answer', { key: 'moment-0', value: '0' }); await no(() => go(gs[2], 'answer', { key: 'moment-0', value: '7' }), /one of the choices/); assert.deepEqual((await shown()).split, [2, 0])
  await act('item', { no: 1 }); await go(gs[0], 'answer', { key: 'moment-1', value: '1,900' }); await go(gs[1], 'answer', { key: 'moment-1', value: '50' }); let t = await shown(); assert.equal(t.count, 2); assert.ok(!JSON.stringify(t).match(/2 billion|2000|secret|Guest/)); assert.ok(!JSON.stringify(await load(gs[2])).match(/2 billion|2000|secret note/))
  await act('reveal'); t = await shown(); assert.equal(t.ask.shown, '2 billion'); assert.deepEqual(t.closest, ['Guest0']); await no(() => go(gs[2], 'answer', { key: 'moment-1', value: '3' }), /closed/)
  await act('stage', { stage: 'stories' }); t = await shown(); assert.equal(t.of, 2); await act('item', { no: 1 }); await act('item', { no: 5 }); assert.equal((await shown()).no, 2)
  await act('stage', { stage: 'word' }); for (const [i, w] of ['Hope', 'hope ', 'Tired out', 'Rest', 'Hope'].entries()) await go(gs[i], 'answer', { key: 'word', value: w }); assert.deepEqual((await shown()).words, [['Hope', 3], ['Rest', 1], ['Tired', 1]])
  await act('ask_room', { q: 'More wine?', options: ['Yes', 'No', 'Yes'] }); await go(gs[0], 'answer', { key: 'ask-1', value: '1' }); assert.deepEqual((await shown()).split, [0, 1]); await act('ask_room', { q: '' }); await act('ask_room', { q: 'One word?' }); assert.equal((await shown()).ask.key, 'ask-2'); await act('ask_room', { q: '' })
  await no(() => go(gs[0], 'promise', { cipher: 'abc', iv: 'def' }), /passed/); await act('stage', { stage: 'promise' }); await no(() => go(gs[0], 'promise', { cipher: 'plain words here!', iv: 'x' }), /went wrong/); v = await go(gs[0], 'promise', { cipher: 'abc', iv: 'def' }); assert.equal(v.tonight.written, true); await no(() => go(gs[0], 'promise', { cipher: 'abc', iv: 'def' }), /already/)
  await go(gs[1], 'progress', { id: v.promise.id, progress: 5 }); await go(gs[0], 'progress', { id: v.promise.id, progress: 3 }); assert.equal((await load(gs[0])).promise.progress, 3); assert.equal((await load(gs[1])).promise, null); assert.ok(!('promises' in await host({ action: 'overview' })))
  await act('end'); assert.equal((await load(gs[0])).met.filter(m => m.date === '2027-12-28').length, 4)
})
test('members can have their own price, and a passed-on seat goes back to the full one', async () => {
  env.today = '2028-01-10'; const m = room[2], newcomer = room[15], base = { date: '2028-03-20', price_kobo: 4500000, deposit_kobo: 1000000, seats: 20, guests_each: 2, half_days: 14, move_days: 7, full_days: 2, venue: 'The Sojourner', status: 'open', opens_members: '2028-01-01', opens_waitlist: '2028-01-01' }
  await store.set('editions', {}, { status: 'closed' }); await no(() => host({ action: 'save_edition', edition: { ...base, member_price_kobo: 5000000 } }), /members' price/); await host({ action: 'save_edition', edition: { ...base, member_price_kobo: 2500000 } })
  const e = (await store.all('editions', { status: 'open' }))[0]; await store.add('passes', { organiser_id: org, edition_id: e.id, person_id: newcomer.id })
  let v = await load(m); assert.equal(v.edition.price, 2500000); assert.equal(v.edition.guest_price, 4500000); assert.equal((await load(newcomer)).edition.price, 4500000)
  v = await pay(m, 25000); assert.equal(v.booking.left, 0); assert.equal(v.booking.passLeft, 2000000); await go(m, 'pass_on', { name: newcomer.name, phone: newcomer.phone }); v = await load(newcomer); assert.equal(v.booking.left, 2000000); assert.equal(v.booking.paid, 2500000)
})
test('who really sat where decides who they met, and sharing can change any time', async () => {
  env.today = '2028-02-05'; const e = await store.add('editions', { organiser_id: org, date: '2028-02-05', status: 'open' }), gs = room.slice(0, 8), act = (action, x = {}) => host({ action, edition_id: e.id, ...x })
  for (const p of gs) { await store.add('bookings', { organiser_id: org, edition_id: e.id, person_id: p.id, status: 'reserved', price_kobo: 100, deposit_kobo: 100, half_days: 14, move_days: 7, full_days: 2, share: 'all' }); await go(p, 'here') }
  await act('draw', { round: 1 }); const seat = async p => (await store.all('seats', { edition_id: e.id, person_id: p.id }))[0], a = gs[0], from = (await seat(a)).table_no, to = from === 1 ? 2 : 1
  await no(() => act('sat_at', { round: 1, person_id: a.id, table_no: 9 }), /no such table/); await no(() => act('sat_at', { round: 1, person_id: room[15].id, table_no: 1 }), /haven't come in/)
  await act('sat_at', { round: 1, person_id: a.id, table_no: to }); const with_ = (await store.all('seats', { edition_id: e.id, table_no: to })).map(x => x.person_id).filter(x => x !== a.id); await act('stage', { stage: 'dinner' }); await act('end')
  const now = async () => (await load(a)).met.filter(x => x.date === '2028-02-05').map(x => x.id).sort(); assert.deepEqual(await now(), [...with_].sort())
  const b = gs.find(g => g.id === with_[0]); await go(b, 'sharing', { share: 'none' }); assert.ok(!(await load(a)).met.some(x => x.id === b.id)); await go(b, 'sharing', { share: 'work' }); assert.equal((await load(a)).met.find(x => x.id === b.id).phone, null); await no(() => go(b, 'sharing', { share: 'x' }), /Choose/)
})
test('a tapped topic counts once for each person and sorts itself', async () => {
  const t = 'Rest without guilt'; await go(room[0], 'suggest', { words: t }); await go(room[0], 'suggest', { words: t }); await go(room[1], 'suggest', { words: t }); const o = await host({ action: 'overview' }), h = o.headings.filter(x => x.name === t); assert.equal(h.length, 1); assert.equal(o.topics.filter(x => x.heading_id === h[0].id).length, 2)
})
test('an edition cannot open for booking without a venue', async () => {
  const e = { date: '2028-07-01', price_kobo: 4500000, deposit_kobo: 1000000, seats: 20, guests_each: 1, half_days: 14, move_days: 7, full_days: 2 }, n = (await store.all('editions', {})).length
  await no(() => host({ action: 'save_edition', edition: { ...e, venue: ' ', status: 'open' } }), /Add the venue/); assert.equal((await store.all('editions', {})).length, n)
})
test('guests choose a main until everything is due, and what they do not eat is not kept', async () => {
  env.today = '2028-05-01'; const p = room[3]; await store.set('editions', {}, { status: 'closed' })
  await host({ action: 'save_edition', edition: { date: '2028-06-01', price_kobo: 4500000, deposit_kobo: 1000000, seats: 20, guests_each: 1, half_days: 14, move_days: 7, full_days: 2, venue: 'The Sojourner', status: 'open', opens_members: '2028-01-01', serving: 'choose', mains: [{ name: 'Efo riro', note: 'x' }, { name: ' ' }, { name: 'Pasta' }] } })
  const e = (await store.all('editions', { status: 'open' }))[0]; assert.equal(e.mains.length, 2); await no(() => go(p, 'dinner', { main: 'Pasta' }), /seat reserved/); await pay(p, 10000)
  await no(() => go(p, 'dinner', { main: 'Lobster' }), /from the menu/); await go(p, 'dinner', { main: 'Pasta' }); let v = await go(p, 'dinner', { main: 'Efo riro', diet: 'Nuts' }); assert.equal(v.booking.main, 'Efo riro')
  env.today = '2028-05-30'; assert.equal((await load(p)).booking.canChoose, true); env.today = '2028-05-31'; await no(() => go(p, 'dinner', { main: 'Pasta' }), /kitchen has/)
  env.today = '2028-06-01'; await go(p, 'here'); await host({ action: 'end', edition_id: e.id }); const b = (await store.all('bookings', { edition_id: e.id }))[0]; assert.equal(b.diet, ''); assert.equal(b.main, 'Efo riro')
})
test('an announced date can be picked but not paid for or moved to, and a buffet only asks what you do not eat', async () => {
  env.today = '2029-01-05'; const p = room[4], base = { price_kobo: 4500000, deposit_kobo: 1000000, seats: 20, guests_each: 1, half_days: 14, move_days: 7, full_days: 2, opens_members: '2029-01-01' }
  await host({ action: 'save_edition', edition: { ...base, date: '2029-03-01', venue: 'Here', status: 'open', mains: [{ name: 'Jollof' }] } }); await host({ action: 'save_edition', edition: { ...base, date: '2029-06-01', status: 'planned' } })
  let v = await load(p); assert.equal(v.edition.date, '2029-03-01'); assert.equal(v.edition.serving, 'buffet'); assert.equal(v.edition.mains.length, 1); assert.equal(v.next.length, 0); assert.equal(v.dates.length, 1); const later = v.dates[0].id
  v = await go(p, 'not_now', { answer: later }); assert.equal(v.edition, null); assert.equal((await store.all('passes', { person_id: p.id })).at(-1).later_id, later); await no(() => pay(p, 10000), /no seat/); await go(p, 'come_back')
  await pay(p, 10000); await no(() => go(p, 'move', { edition_id: later }), /still to come/); v = await go(p, 'dinner', { diet: 'Pork' }); assert.equal(v.booking.diet, 'Pork'); assert.equal(v.booking.main, ''); assert.equal(v.booking.owes, 1500000)
  await go(p, 'suggest', { words: 'Rest without guilt' }); v = await go(p, 'suggest', { words: 'Rest without guilt', off: true }); assert.ok(!v.picked.includes('Rest without guilt'))
})
test("a guest's story is kept, and the host's summary of it stays", async () => {
  env.today = '2029-01-06'; const p = room[4], me = async () => (await store.all('people', { id: p.id }))[0], say = work => go(p, 'answers', { work, share: 'all' })
  await store.set('people', { id: p.id }, { work: '', story: '' }); await say('A long story'); assert.equal((await me()).work, 'A long story'); await say('A longer story'); assert.equal((await me()).work, 'A longer story')
  await store.set('people', { id: p.id }, { work: 'Architect' }); const v = await say('The longest story'); assert.equal((await me()).work, 'Architect'); assert.equal((await me()).story, 'The longest story'); assert.equal(v.card.work, 'Architect')
})
test('personal links are short, start with the first name and never repeat', async () => {
  const { rows } = await db.query("select n, short_token(n) t from unnest(array['Kamsi Obika','Jo B','Ọláìtán Bello','X','','Oluwaseunfunmilayo A']) n, generate_series(1, 300)")
  for (const r of rows) assert.match(r.t, /^[a-z]{2,16}-[a-km-np-z2-9]{10,13}$/), assert.ok(r.t.length >= 16 && r.t.length <= 27, r.t)
  assert.equal(new Set(rows.map(r => r.t)).size, rows.length); assert.ok(rows.find(r => r.n.startsWith('Kamsi')).t.startsWith('kamsi-')); assert.ok(rows.find(r => r.n.startsWith('Ọl')).t.startsWith('olaitan-'))
  const p = await store.add('people', { organiser_id: org, name: 'Ngozi Test', phone: '2348099990001', status: 'attended' }); assert.match(p.token, /^ngozi-/); assert.equal((await go(p, 'load')).first, 'Ngozi')
})
test("another organiser can't touch these", async () => { const other = (await store.add('organisers', { name: 'Other' })).id; const o = await C.hostAction(store, other, { action: 'overview' }, env); assert.equal(o.editions.length + o.bookings.length, 0); await assert.rejects(C.hostAction(store, other, { action: 'save_edition', edition: { ...easter, title: 'Mine' } }, env)); await C.hostAction(store, other, { action: 'invite', edition_id: easter.id, person_ids: [kemi.id] }, env).then(() => assert.fail(), () => {}) })

/* ─────────── Practice ─────────── */
const pOut = await build({ entryPoints: ['supabase/functions/_shared/practice.ts'], bundle: true, format: 'esm', write: false })
const X = await import('data:text/javascript;base64,' + Buffer.from(pOut.outputFiles[0].text).toString('base64'))
const space = async email => { const id = (await store.add('organisers', { name: 'Practice: ' + email, practice_for: email })).id; await X.fillPractice(async (t, rows) => { for (const r of rows) await store.add(t, r) }, id, env); return id }
test('a practice evening runs from the doors to the after page by itself', async () => {
  env.today = '2027-04-05'; const real = JSON.stringify([(await store.all('people', { organiser_id: org })).length, (await store.all('editions', { organiser_id: org })).length, (await store.all('bookings', { organiser_id: org })).length])
  const id = await space('a@x'), h = b => C.hostAction(store, id, b, env), view = await X.practiceView(store, id, env), ed = view.edition_id, run = async (action, x = {}) => h({ action, edition_id: ed, ...x }), wait = async n => { for (let i = 0; i < n; i++) await X.stir(store, id, env) }
  assert.deepEqual(view.you.map(y => y.name), ['Bayo Martins', 'Kemi Lawal', 'Tolu Bankole', 'Dele Akin'])
  await wait(3); assert.equal((await store.all('bookings', { edition_id: ed })).filter(b => b.arrived_at).length, 0, 'nobody comes before the doors open')
  await run('stage', { stage: 'doors' }); await wait(12)
  const here = async () => (await store.all('bookings', { edition_id: ed })).filter(b => b.arrived_at).length
  assert.equal(await here(), 10); const [b, k] = await Promise.all(view.you.slice(0, 2).map(y => C.guestAction(store, { action: 'here', token: y.token }, env))); assert.equal(b.tonight.here, true); assert.equal(k.tonight.here, true); assert.equal(await here(), 12)
  await run('missions'); await run('draw', { round: 1 }); await wait(2); assert.equal(await here(), 13, 'the late one takes a seat'); assert.equal((await store.all('seats', { edition_id: ed, round: 1 })).length, 13)
  await run('draw', { round: 2 }); await run('stage', { stage: 'pairs' }); await wait(8); let o = await h({ action: 'overview' }); assert.equal(o.live.count, 11); assert.equal(o.live.split[0] + o.live.split[1], 11)
  await run('ask_room', { q: 'One word?', options: [] }); await wait(8); o = await h({ action: 'overview' }); assert.equal(o.live.words.reduce((t, w) => t + w[1], 0), 11)
  await run('stage', { stage: 'closing' }); await wait(8); o = await h({ action: 'overview' }); assert.equal(o.answered[ed], 11)
  await run('end'); await wait(2); const met = await C.guestAction(store, { action: 'load', token: view.you[0].token }, env); assert.ok(met.met.length > 2)
  await run('coffee_suggest'); assert.equal(JSON.stringify([(await store.all('people', { organiser_id: org })).length, (await store.all('editions', { organiser_id: org })).length, (await store.all('bookings', { organiser_id: org })).length]), real, 'the real list is untouched')
})
test('practice payments are pretend, and a real one is refused before Paystack', async () => {
  const id = await space('b@x'), tolu = (await X.practiceView(store, id, env)).you[2], v = await C.guestAction(store, { action: 'load', token: tolu.token }, env), before = Object.keys(paidAt).length
  assert.equal(v.booking, null); assert.equal(v.from.name, 'Bayo Martins'); assert.equal(v.least, 1000000)
  await assert.rejects(C.guestAction(store, { action: 'pay', token: tolu.token, amount_kobo: 1e6, email: 't@x.com' }, env), /No real payments/); assert.equal(Object.keys(paidAt).length, before)
  await X.pretendPay(store, { token: tolu.token, edition_id: v.edition.id, amount_kobo: 1e6, email: 't@x.com' }, env); const w = await C.guestAction(store, { action: 'load', token: tolu.token }, env); assert.equal(w.booking.paid, 1000000); assert.equal(w.booking.left, 3500000)
  await no(() => X.pretendPay(store, { token: tolu.token, edition_id: v.edition.id, amount_kobo: 9e6 }, env), /left to pay/)
  const real = await who('Ngozi Test'); await no(() => X.pretendPay(store, { token: real.token, edition_id: easter.id, amount_kobo: 1e6 }, env), /one of ours/); await no(() => X.pretendPay(store, { token: tolu.token, edition_id: easter.id, amount_kobo: 1e6 }, env), /one of ours/)
  assert.match((await store.add('people', { organiser_id: id, name: 'Added Later', phone: '2347000000999' })).token, /^practice-added-/)
  env.today = '2027-04-08'; await X.practiceView(store, id, env); assert.ok((await store.all('editions', { organiser_id: id })).some(e => e.date === '2027-04-08'), 'the evening is still tonight on another day')
})

/* ─────────── The crew ─────────── */
const kOut = await build({ entryPoints: ['supabase/functions/_shared/crew_core.ts'], bundle: true, format: 'esm', write: false })
const K = await import('data:text/javascript;base64,' + Buffer.from(kOut.outputFiles[0].text).toString('base64'))
test('the crew: three at most, each with a page that shows their jobs and nothing about guests', async () => {
  env.today = '2027-05-02'; const id = await space('c@x'), h = b => C.hostAction(store, id, b, env), ed = (await X.practiceView(store, id, env)).edition_id, crew = async () => (await h({ action: 'overview' })).crew
  let c = await crew(); assert.equal(c.length, 2); const dele = c.find(x => x.name === 'Dele Akin'), ronke = c.find(x => x.name === 'Ronke Ade')
  await no(() => h({ action: 'crew_save', name: 'Ada', phone: '123', job: 'games' }), /phone number/); await no(() => h({ action: 'crew_save', name: 'Ada', phone: '08012345678', job: 'boss' }), /what they will do/)
  await h({ action: 'crew_save', name: 'Ada Obi', phone: '08012345678', job: 'games' }); await no(() => h({ action: 'crew_save', name: 'Four', phone: '08012345679', job: 'games' }), /already have 3/); await no(() => h({ action: 'crew_save', id: dele.id, name: 'Dele', phone: '08012345678', job: 'games' }), /already on your crew/)
  const ada = (await crew()).find(x => x.name === 'Ada Obi'); assert.match(ada.token, /^practice-ada-[a-z0-9]{10,}$/)
  const see = (a = 'load', x = {}) => K.crewAction(store, { token: dele.token, action: a, ...x }, env); let v = await see()
  assert.equal(v.title, 'Before the doors open'); assert.equal(v.here, false); assert.equal(v.then.title, 'Arrivals and games')
  v = await see('here'); assert.equal(v.here, true); v = await see('tick', { key: v.tasks[0].key, done: true }); assert.equal(v.tasks[0].done, true); v = await see('tick', { key: 'photos:doors:0', done: true }); assert.equal((await store.all('crew_log', { crew_id: dele.id }))[0].done.length, 1, "only their own jobs")
  await h({ action: 'stage', edition_id: ed, stage: 'doors' }); for (let i = 0; i < 30; i++) await X.stir(store, id, env)
  v = await see(); assert.equal(v.title, 'Arrivals and games'); assert.ok(v.room.in > 0); assert.equal(v.dinner, '')
  const names = (await store.all('people', { organiser_id: id })).map(p => p.name); for (const n of names) assert.ok(!JSON.stringify(v).includes(n), 'no guest is named'); assert.ok(!/2347|token|kobo/.test(JSON.stringify(v)))
  let o = await h({ action: 'overview' }); assert.ok(o.crew_log.find(l => l.crew_id === ronke.id).here_at); assert.equal(o.crew_log.find(l => l.crew_id === ronke.id).done.length, 2)
  await h({ action: 'crew_tick', edition_id: ed, key: 'host:doors:0', done: true }); await h({ action: 'crew_tick', edition_id: ed, key: 'nonsense', done: true }); o = await h({ action: 'crew_here', edition_id: ed, crew_id: ada.id, here: true }); assert.deepEqual(o.editions.find(e => e.id === ed).host_done, ['host:doors:0']); assert.ok(o.crew_log.find(l => l.crew_id === ada.id).here_at)
  await h({ action: 'draw', edition_id: ed, round: 1 }); v = await see(); assert.match(v.dinner, /\d:\d\d/)
  env.today = '2027-05-03'; assert.equal((await see()).title, 'First tables', 'past midnight it is still tonight'); await h({ action: 'end', edition_id: ed }); assert.equal((await see()).over, true)
  env.today = '2027-05-05'; v = await see(); assert.equal(v.title, undefined); assert.equal(v.next.date, '2027-06-06')
  await no(() => K.crewAction(store, { token: 'practice-you-nobody' }, env), /one of ours/); await no(() => host({ action: 'crew_here', edition_id: easter.id, crew_id: dele.id, here: true }), /no longer on your crew/); await host({ action: 'crew_drop', id: dele.id }); assert.equal((await crew()).length, 3, "another host can't touch them")
  await h({ action: 'crew_drop', id: dele.id }); await no(() => see(), /one of ours/)
})
test('the crew names every job for every part, in the host\'s view too', async () => {
  const j = await build({ entryPoints: ['supabase/functions/_shared/jobs.ts'], bundle: true, format: 'esm', write: false }), J = await import('data:text/javascript;base64,' + Buffer.from(j.outputFiles[0].text).toString('base64'))
  for (const st of ['', 'doors', 'word', 'moments', 'tables', 'topics', 'pairs', 'dinner', 'stories', 'fishbowl', 'toast', 'promise', 'closing', 'done']) assert.ok(J.tasksFor('host', st).length, st)
  assert.equal(J.tasksFor('arrivals+games', 'doors').length, 5)
})

/* ─────────── The numbers ─────────── */
const N = await import('../src/numbers/count.js')
test('filling in someone\'s past keeps their evenings and who brought them', async () => {
  const list = async () => store.all('people', { organiser_id: org }), [a, b] = await list()
  await host({ action: 'history', id: b.id, evenings: [{ label: 'Two', date: '2023-04-08' }, { label: 'One', date: '2022-06-25' }, { label: 'One', date: '2022-06-25' }, { label: '', date: 'x' }], how: 'person', brought_by: a.id })
  let x = (await list()).find(p => p.id === b.id); assert.deepEqual(x.attended.map(e => e.label), ['One', 'Two']); assert.equal(x.brought_by, a.id); assert.equal(x.came_through, a.name); assert.equal(x.status, 'attended'); assert.ok(x.history_at)
  await no(() => host({ action: 'history', id: b.id, evenings: [], how: 'person', brought_by: b.id }), /who brought/); await no(() => host({ action: 'history', id: '00000000-0000-0000-0000-000000000000', evenings: [], how: 'us' }), /no longer/)
  await host({ action: 'history', id: b.id, evenings: [], how: 'us' }); x = (await list()).find(p => p.id === b.id); assert.equal(x.brought_by, null); assert.equal(x.came_through, ''); assert.equal(x.status, 'attended', 'never pushed back to the waitlist')
  const ed = (await store.all('editions', { organiser_id: org }))[0]; await host({ action: 'food_cost', edition_id: ed.id, naira: '600,000' }); assert.equal(Number((await store.all('editions', { id: ed.id }))[0].food_kobo), 60000000); await no(() => host({ action: 'food_cost', edition_id: ed.id, naira: '-' + '9'.repeat(12) }), /look right/)
})
test('the counting: ambassadors, returners, each evening and who is drifting', () => {
  const E = { a: { label: 'A', date: '2022-06-25' }, b: { label: 'B', date: '2025-03-31' }, c: { label: 'C', date: '2026-12-29' } }, P = (id, at, x = {}) => ({ id, name: id, status: 'attended', attended: at, came_how: '', ...x })
  const ppl = [P('host', [E.a, E.c]), P('ann', [E.a, E.b, E.c]), P('bob', [E.b], { came_how: 'person', brought_by: 'ann' }), P('cat', [E.b, E.c], { came_how: 'person', brought_by: 'ann' }), P('dan', [E.c], { came_how: 'person', brought_by: 'bob' }), P('eve', [E.c], { came_how: 'person', brought_by: 'bob' }), P('fay', [E.c], { came_how: 'person', brought_by: 'bob' }), P('gus', [E.c], { came_how: 'person', brought_by: 'host' }), P('hal', [E.c]), P('ivy', [], { status: 'invited', came_how: 'person', brought_by: 'ann' }), P('jon', [E.c], { came_how: 'us' })]
  const passes = [{ person_id: 'hal', invited_by: 'cat', sent_at: '2026-12-01' }, { person_id: 'jon', invited_by: 'cat', sent_at: '2026-12-01' }], all = N.evenings(ppl, [{ label: 'Old', date: '2022-10-02' }])
  assert.deepEqual(all.map(e => e.label), ['A', 'Old', 'B', 'C'])
  assert.deepEqual(N.ambassadors(ppl, passes, ['host']).map(a => [a.person.id, a.brought.length, a.back]), [['ann', 2, 1], ['bob', 3, 0], ['cat', 1, 0]])
  assert.deepEqual(N.returning(ppl, all), { of: 4, back: 3 })
  assert.deepEqual(N.eachEvening(ppl, all).map(e => [e.label, e.came, e.fresh]), [['C', 9, 6], ['B', 3, 2], ['Old', 0, 0], ['A', 2, 2]])
  assert.deepEqual(N.drifting(ppl, '2027-01-02').map(p => p.id), ['bob']); assert.equal(N.toFill([...ppl, P('zed', [], { history_at: 'x' })]).length, 10)
})
test('someone abroad stays on the list, apart from ordinary invitations', async () => {
  const p = (await store.all('people', { organiser_id: org }))[1], area = async () => (await store.all('people', { id: p.id }))[0].area
  await host({ action: 'history', id: p.id, evenings: p.attended, how: 'us', area: 'Abroad' }); assert.equal(await area(), 'Abroad')
  await host({ action: 'history', id: p.id, evenings: p.attended, how: 'us' }); assert.equal(await area(), 'Abroad', 'left alone when not said')
  await host({ action: 'history', id: p.id, evenings: p.attended, how: 'us', area: 'Mars' }); assert.equal(await area(), 'Abroad')
  await host({ action: 'history', id: p.id, evenings: p.attended, how: 'us', area: '' }); assert.equal(await area(), '')
  const j = await build({ entryPoints: ['src/people/lib.js'], bundle: true, format: 'esm', write: false, define: { 'import.meta.env': '{}', window: '{"location":{"pathname":"/host"}}' } }), L = await import('data:text/javascript;base64,' + Buffer.from(j.outputFiles[0].text).toString('base64'))
  const A = (id, date, area) => ({ id, name: id, status: 'attended', attended: [{ label: 'X' + date, date }], area }), ppl = [A('here', '2022-06-25', 'Island'), A('away', '2022-06-25', 'Abroad'), A('now', '2026-12-29', '')]
  const ids = (k, inv) => L.groups(ppl, inv).find(g => g.key === k)?.people.map(p => p.id)
  assert.deepEqual(ids('attended'), ['here', 'away', 'now']); assert.deepEqual(ids('quiet'), ['here']); assert.deepEqual(ids('missed'), ['here']); assert.deepEqual(ids('abroad'), ['away'])
  assert.deepEqual(ids('attended', true), ['here', 'now']); assert.deepEqual(ids('all', true), ['here', 'now']); assert.deepEqual(ids('abroad', true), ['away'])
  assert.deepEqual(N.drifting(ppl, '2027-01-02').map(p => p.id), ['here'])
})
test('evenings before the site: added, renamed, removed, and who came to each', async () => {
  const j = await build({ entryPoints: ['supabase/functions/_shared/past_core.ts'], bundle: true, format: 'esm', write: false }), { pastHost } = await import('data:text/javascript;base64,' + Buffer.from(j.outputFiles[0].text).toString('base64'))
  const env2 = { today: '2027-01-02', now: '2027-01-02T09:00:00Z', phone: C.normPhone }, go = (b, o = org) => pastHost(store, o, b, env2)
  const hist = async () => (await store.all('organisers', { id: org }))[0].history.map(e => `${e.label} ${e.date}`), who = async id => (await store.all('people', { id }))[0], at = async id => (await who(id)).attended.map(a => a.label)
  assert.equal(await go({ action: 'overview' }), null)
  await go({ action: 'past_save', label: 'Second', date: '2022-10-02' }); await go({ action: 'past_save', label: 'First', date: '2022-06-25' }); assert.deepEqual(await hist(), ['First 2022-06-25', 'Second 2022-10-02'])
  await no(() => go({ action: 'past_save', label: 'Again', date: '2022-06-25' }), /already have/); await no(() => go({ action: 'past_save', label: 'Soon', date: '2027-01-02' }), /hasn't passed/); await no(() => go({ action: 'past_save', label: '', date: '2022-01-01' }), /called/)
  // one person, with everything known about them
  const host1 = (await store.all('people', { organiser_id: org }))[0]
  const r = await go({ action: 'add_people', rows: [{ name: 'Ladi Past', phone: '+44 7700 900123', email: 'Ladi@X.com' }], status: 'attended', evenings: [{ label: 'Second', date: '2022-10-02' }, { label: 'First', date: '2022-06-25' }], how: 'person', brought_by: host1.id, area: 'Abroad' })
  let p = await who(r.ids[0]); assert.deepEqual([r.added, r.already, p.phone, p.email, p.status, p.area, p.brought_by, p.came_through], [1, 0, '447700900123', 'ladi@x.com', 'attended', 'Abroad', host1.id, host1.name]); assert.deepEqual(await at(p.id), ['First', 'Second']); assert.ok(p.history_at)
  await no(() => go({ action: 'add_people', rows: [{ name: 'X', phone: '12' }] }), /phone number/); await no(() => go({ action: 'add_people', rows: [{ name: 'X', phone: '08011112222', email: 'no' }] }), /email/); await no(() => go({ action: 'add_people', rows: [{ name: 'X', phone: '08011112222' }], how: 'person', brought_by: 'x'.repeat(0) || '00000000-0000-0000-0000-000000000000' }), /who brought/)
  // the same number again: nothing known is lost, only what's new goes in
  const again = await go({ action: 'add_people', rows: [{ name: 'Other Name', phone: '447700900123' }], status: 'waitlist', evenings: [{ label: 'Third', date: '2023-04-08' }], how: 'us', area: 'Island' })
  p = await who(p.id); assert.deepEqual([again.added, again.already, again.name, p.name, p.area, p.came_how, p.status], [0, 1, 'Ladi Past', 'Ladi Past', 'Abroad', 'person', 'attended']); assert.deepEqual(await at(p.id), ['First', 'Second', 'Third'])
  const many = await go({ action: 'add_people', rows: [{ name: 'M One', phone: '08011110001' }, { name: 'M Two', phone: '08011110002' }, { name: 'M Two', phone: '0801 111 0002' }, { name: 'bad', phone: '1' }], status: 'invited' }); assert.deepEqual([many.added, many.already, many.skipped], [2, 0, 1]); assert.equal((await who(many.ids[0])).status, 'invited')
  // ticking and unticking touches only the people sent
  await go({ action: 'came', label: 'First', date: '2022-06-25', add: many.ids, drop: [p.id] }); assert.deepEqual(await at(p.id), ['Second', 'Third']); assert.equal((await who(many.ids[1])).status, 'attended')
  await go({ action: 'came', label: 'First', date: '2022-06-25', add: many.ids, drop: [] }); assert.deepEqual(await at(many.ids[0]), ['First'])
  await go({ action: 'came', label: 'Third', date: '2023-04-08', add: [many.ids[0]], drop: [] }); assert.ok((await hist()).includes('Third 2023-04-08')); await no(() => go({ action: 'came', label: 'Z', date: '2030-01-01', add: many.ids }), /which evening/)
  // a new name or date follows everyone who came
  await go({ action: 'past_save', was: '2022-06-25', label: 'Yellow', date: '2022-06-24' }); assert.deepEqual((await who(many.ids[1])).attended, [{ date: '2022-06-24', label: 'Yellow' }]); await no(() => go({ action: 'past_save', was: '2022-06-24', label: 'Yellow', date: '2022-10-02' }), /already have/)
  await go({ action: 'past_drop', date: '2022-06-24' }); assert.deepEqual(await at(many.ids[0]), ['Third']); assert.deepEqual(await at(many.ids[1]), []); assert.ok(!(await hist()).some(x => x.startsWith('Yellow')))
  const ed = (await store.all('editions', { organiser_id: org }))[0]; await no(() => go({ action: 'past_drop', date: ed.date }), /on the site/)
  const other = await store.add('organisers', { name: 'Elsewhere' }); await go({ action: 'came', label: 'Third', date: '2023-04-08', add: [many.ids[1]], drop: [many.ids[0]] }, other.id); assert.deepEqual(await at(many.ids[0]), ['Third'], "another organiser can't touch these")
})
let failed = 0
for (const [name, f] of T) try { await f(); console.log('ok   ' + name) } catch (e) { failed++; console.log('FAIL ' + name + '\n     ' + (e.stack || e).split('\n').slice(0, 4).join('\n     ')) }
process.exit(failed ? 1 : 0)
