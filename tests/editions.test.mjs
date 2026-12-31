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
for (const f of ['20270101_people_and_messages.sql', '20270102_editions_and_bookings.sql', '20270102_editions_and_bookings.sql']) await db.exec(mig(f))

const fix = r => { for (const k in r) if (r[k] instanceof Date) r[k] = k === 'date' || k.startsWith('opens_') ? r[k].toISOString().slice(0, 10) : r[k].toISOString(); return r }
const cond = (w, n = 0) => Object.keys(w).map((k, i) => `"${k}"=$${i + 1 + n}`).join(' and ') || 'true'
const store = {
  all: async (t, w) => (await db.query(`select * from ${t} where ${cond(w)}`, Object.values(w))).rows.map(fix),
  add: async (t, r) => fix((await db.query(`insert into ${t}(${Object.keys(r).map(k => `"${k}"`)}) values(${Object.keys(r).map((_, i) => '$' + (i + 1))}) returning *`, Object.values(r))).rows[0]),
  set: async (t, w, p) => (await db.query(`update ${t} set ${Object.keys(p).map((k, i) => `"${k}"=$${i + 1}`)} where ${cond(w, Object.keys(p).length)} returning *`, [...Object.values(p), ...Object.values(w)])).rows.map(fix),
}
let n = 0, paidAt = {}, bad = new Set()
const env = { today: '2027-02-22', get now() { return env.today + 'T10:00:00.000Z' }, phone: v => { const d = String(v || '').replace(/\D/g, ''); return d.length === 11 ? '234' + d.slice(1) : d.length === 13 ? d : null }, code: k => 'c'.repeat(k - 4) + String(++n).padStart(4, '0'),
  pay: { start: async p => { paidAt[p.reference] = p.amount; return 'url' }, check: async r => ({ ok: !bad.has(r), amount: paidAt[r] }) } }
const org = (await store.all('organisers', {}))[0].id, host = b => C.hostAction(store, org, b, env)
const who = async name => (await store.all('people', { name }))[0]
const go = (p, action, x = {}) => C.guestAction(store, { token: p.token, action, ...x }, env)
const pay = async (p, naira, email = 'a@x.com') => { const r = await go(p, 'pay', { amount_kobo: naira * 100, email }); return go(p, 'check', { reference: r.reference }) }
const no = (f, re) => assert.rejects(f, e => { assert.match(e.message, re); return true })
const T = []; const test = (name, f) => T.push([name, f])

let easter, june, bayo, kemi, tolu
test('the host opens an edition', async () => {
  let o = await host({ action: 'overview' }); [easter, june] = o.editions; assert.equal(o.editions.length, 3)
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
  const v = await pay(bayo, 10000); assert.equal(v.payment, 'paid'); assert.equal(v.booking.paid, 1000000); assert.equal(v.booking.left, 3500000); assert.equal(v.booking.due, '2027-03-14'); assert.equal(v.booking.owes, 1250000)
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
  await no(() => go(bayo, 'give', { name: 'Z', phone: '08020000002', line: 'x' }), /all your seats/)
  const v = await go(tolu, 'load'); assert.equal(v.from.name, 'Bayo Martins'); assert.equal(v.give, null); assert.equal(v.member, false)
})
test('rules booked under are kept when the edition changes', async () => {
  const o = await host({ action: 'save_edition', edition: { ...easter, status: 'open', seats: 3, price_kobo: 5200000, date: '2027-03-29' } }); assert.equal(o.moved, 1)
  const v = await go(bayo, 'load'); assert.equal(v.edition.price, 4500000); assert.equal(v.deadlines.half, '2027-03-15'); assert.equal((await go(tolu, 'load')).edition.price, 5200000)
  await host({ action: 'save_edition', edition: { ...easter, status: 'open', seats: 3 } })
})
test('late bookings pay more to reserve', async () => {
  env.today = '2027-03-13'; assert.equal((await go(tolu, 'load')).least, 1000000); env.today = '2027-03-14'; assert.equal((await go(tolu, 'load')).least, 2250000); env.today = '2027-03-21'; assert.equal((await go(tolu, 'load')).least, 4500000)
})
test('someone behind is asked for the half they owe, then everything', async () => {
  env.today = '2027-03-15'; let v = await go(bayo, 'load'); assert.equal(v.booking.late, true); assert.equal(v.least, 1250000); env.today = '2027-03-26'; v = await go(bayo, 'load'); assert.equal(v.least, 3500000); env.today = '2027-02-22'
})
test('answers need a choice about what others can see', async () => {
  await no(() => go(bayo, 'answers', { work: 'Logistics' }), /Choose/); const v = await go(bayo, 'answers', { work: 'Logistics', help: 'Trucks', meet: 'Writers', share: 'work' }); assert.equal(v.booking.answered, true); assert.equal((await who('Bayo Martins')).meet, 'Writers')
  assert.equal((await go(bayo, 'prepare', { topic: '', ask: '' })).booking.prepared, true); await no(() => go(tolu, 'prepare', { topic: 'x' }), /reserved yet/)
})
test('not this time, then a change of mind', async () => {
  let v = await go(tolu, 'not_now', { answer: june.id }); assert.equal(v.edition, null); assert.equal((await store.all('passes', { person_id: tolu.id }))[0].later_id, june.id)
  v = await go(tolu, 'come_back'); assert.equal(v.edition.title, 'Easter edition'); v = await go(tolu, 'not_now', { answer: 'stop' }); assert.equal(v.stopped, true); await no(() => pay(tolu, 10000), /no seat/); await go(tolu, 'come_back')
  await no(() => go(bayo, 'not_now', { answer: 'unsure' }), /plans have changed/)
})
test('money moves once, before the last day', async () => {
  env.today = '2027-03-22'; await no(() => go(bayo, 'move', { edition_id: june.id }), /last day/); env.today = '2027-03-21'
  const v = await go(bayo, 'move', { edition_id: june.id }); assert.equal(v.edition.title, 'June edition'); assert.equal(v.booking.paid, 1000000); assert.equal(v.booking.canMove, false); await no(() => go(bayo, 'move', { edition_id: easter.id }), /once already|still to come/); env.today = '2027-02-22'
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
test("another organiser can't touch these", async () => { const other = (await store.add('organisers', { name: 'Other' })).id; const o = await C.hostAction(store, other, { action: 'overview' }, env); assert.equal(o.editions.length + o.bookings.length, 0); await assert.rejects(C.hostAction(store, other, { action: 'save_edition', edition: { ...easter, title: 'Mine' } }, env)); await C.hostAction(store, other, { action: 'invite', edition_id: easter.id, person_ids: [kemi.id] }, env).then(() => assert.fail(), () => {}) })
let failed = 0
for (const [name, f] of T) try { await f(); console.log('ok   ' + name) } catch (e) { failed++; console.log('FAIL ' + name + '\n     ' + (e.stack || e).split('\n').slice(0, 4).join('\n     ')) }
process.exit(failed ? 1 : 0)
