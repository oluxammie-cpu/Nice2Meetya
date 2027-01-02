// Everything editions and bookings do, kept apart from where the data lives.
// The server gives it the real database and Paystack; the practice copy gives it memory and pretend payments.
import { addDays, daysBetween, deadlines, leastNow, standing, cardFee, longDate } from './terms.ts'
import { historyHost } from './history_core.ts'
import { crewHost } from './crew_core.ts'
import { eveningHost, eveningGuest, tonightFor, extrasFor, cleanKit, cleanRun, screenView, liveTally } from './evening_core.ts'
import { yearHost, yearGuest, noteTopic } from './year_core.ts'
import { Oops, text, one, isDate, type Row, type Store, type Env } from './core.ts'
export { Oops, normPhone, type Store, type Env, type Pay } from './core.ts'

const first = (n: string) => text(n).split(/\s+/)[0]
const goodEmail = (e: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e)
const HOLD = 30 * 60000 // a seat is kept this long while someone is at the payment page

const paidOn = (payments: Row[], id: string) => payments.filter(p => p.booking_id === id && p.status === 'paid').reduce((t, p) => t + p.amount_kobo, 0)

async function seatsTaken(s: Store, ed: Row, env: Env, except = '') {
  const rows = await s.all('bookings', { edition_id: ed.id })
  return rows.filter(b => b.person_id !== except && (b.status === 'reserved' ||
    (b.status === 'started' && Date.parse(env.now) - Date.parse(b.started_at) < HOLD))).length
}

/* ─────────── The host ─────────── */
export async function hostOverview(s: Store, org: string) {
  const w = { organiser_id: org }
  const [editions, passes, bookings, payments, seats, wishes, bonds, coffees, cups, plans, posts, topics, headings, crew, crew_log] = await Promise.all(
    ['editions', 'passes', 'bookings', 'payments', 'seats', 'wishes', 'bonds', 'coffees', 'coffee_people', 'plans', 'posts', 'topics', 'headings', 'crew', 'crew_log'].map(t => s.all(t, w)))
  // Who someone would have liked more time with, and who they kept in touch with, is theirs. The host gets totals only.
  const answered: Row = {}, kept: Row = {}
  for (const x of wishes) (answered[x.edition_id] ||= new Set()).add(x.person_id)
  for (const x of bonds) kept[x.what] = (kept[x.what] || 0) + 1
  editions.sort((a, b) => a.date.localeCompare(b.date))
  const on = editions.filter(e => e.stage && e.stage !== 'done').sort((a, b) => b.date.localeCompare(a.date))[0]
  return {
    editions, passes, live: on ? { edition_id: on.id, ...(await liveTally(s, on)) } : null, bookings: bookings.map(b => ({ ...b, paid: paidOn(payments, b.id) })), seats, kept,
    answered: Object.fromEntries(Object.entries(answered).map(([k, v]) => [k, (v as Set<string>).size])), coffees, cups, plans, posts, topics, headings, crew, crew_log,
  }
}

const LIMITS: Record<string, [number, number, string]> = {
  price_kobo: [100000, 100000000, 'the price'], deposit_kobo: [100000, 100000000, 'the amount that reserves a seat'],
  seats: [1, 500, 'the number of seats'], guests_each: [0, 10, 'the number each member can invite'],
  half_days: [0, 120, 'the days before for half'], move_days: [0, 120, 'the days before for moving'], full_days: [0, 120, 'the days before for everything'],
}

export async function saveEdition(s: Store, org: string, e: Row) {
  const row: Row = {
    theme: text(e.theme, 80), about: text(e.about, 200), date: String(e.date || ''), doors: text(e.doors, 20), dinner: text(e.dinner, 20),
    venue: text(e.venue, 160), opens_members: e.opens_members || null, opens_waitlist: e.opens_waitlist || null,
    status: ['draft', 'planned', 'open', 'closed'].includes(e.status) ? e.status : 'draft',
  }
  if (Array.isArray(e.mains)) row.mains = e.mains.map((m: Row) => ({ name: text(m?.name, 60), note: text(m?.note, 140) })).filter((m: Row) => m.name).slice(0, 8)
  // Nobody pays for a seat without knowing where it is
  if (row.status === 'open' && !row.venue) throw new Oops('Add the venue before you open this for booking. Guests need to know where it is before they pay.')
  if (e.serving) row.serving = e.serving === 'choose' ? 'choose' : 'buffet'
  if (e.kit) row.kit = cleanKit(e.kit)
  if (e.run) row.run = cleanRun(e.run)
  if (!isDate(row.date)) throw new Oops('Choose the date.')
  for (const k of ['opens_members', 'opens_waitlist']) if (row[k] && !isDate(row[k])) throw new Oops('Check the dates seats open.')
  for (const [k, [lo, hi, name]] of Object.entries(LIMITS)) {
    row[k] = Math.round(Number(e[k]))
    if (!Number.isFinite(row[k]) || row[k] < lo || row[k] > hi) throw new Oops(`Check ${name}.`)
  }
  row.member_price_kobo = e.member_price_kobo ? Math.round(Number(e.member_price_kobo)) : null
  if (row.member_price_kobo != null && !(row.member_price_kobo >= 100000 && row.member_price_kobo <= row.price_kobo)) throw new Oops("The members' price should be at least ₦1,000 and no more than the full price.")
  if (row.deposit_kobo > row.price_kobo) throw new Oops('The amount that reserves a seat is more than the price.')
  if (!(row.half_days >= row.move_days && row.move_days >= row.full_days)) throw new Oops('The deadlines are out of order: half comes first, then moving, then everything.')
  if (!e.id) { await s.add('editions', { ...row, organiser_id: org }); return { moved: 0 } }
  const old = await one(s, 'editions', { id: e.id, organiser_id: org })
  if (!old) throw new Oops('That edition is not on your list.')
  await s.set('editions', { id: e.id, organiser_id: org }, row)
  const booked = (await s.all('bookings', { edition_id: e.id })).filter(b => b.status === 'reserved').length
  return { moved: old.date !== row.date ? booked : 0 }
}

export async function invite(s: Store, org: string, editionId: string, ids: string[]) {
  const ed = await one(s, 'editions', { id: editionId, organiser_id: org })
  if (!ed) throw new Oops('That edition is not on your list.')
  const have = new Set((await s.all('passes', { edition_id: ed.id })).map(p => p.person_id))
  for (const id of new Set(ids)) {
    const p = await one(s, 'people', { id, organiser_id: org })
    if (!p || p.no_invites || have.has(id)) continue
    await s.add('passes', { organiser_id: org, edition_id: ed.id, person_id: id })
    if (p.status === 'waitlist') await s.set('people', { id }, { status: 'invited' })
  }
}

export async function markSent(s: Store, org: string, passId: string, now: string) {
  await s.set('passes', { id: passId, organiser_id: org }, { sent_at: now })
}

/** The host lets a seat go. What was paid stays on record and still counts if they are moved to another edition. */
export async function release(s: Store, org: string, id: string) {
  const done = await s.set('bookings', { id, organiser_id: org, status: 'reserved' }, { status: 'released' })
  if (!done.length) throw new Oops('That seat is no longer reserved.')
}

export async function hostMove(s: Store, org: string, id: string, toEdition: string, env: Env) {
  const b = await one(s, 'bookings', { id, organiser_id: org })
  if (!b || !['reserved', 'released'].includes(b.status)) throw new Oops('That booking cannot be moved.')
  await moveTo(s, b, toEdition, env)
}

async function moveTo(s: Store, b: Row, toEdition: string, env: Env) {
  const to = await one(s, 'editions', { id: toEdition, organiser_id: b.organiser_id })
  if (!to || to.status === 'closed' || to.date <= env.today || to.id === b.edition_id) throw new Oops('Choose an edition that is still to come.')
  const there = (await s.all('bookings', { edition_id: to.id, person_id: b.person_id })).find(x => ['started', 'reserved'].includes(x.status))
  if (there?.status === 'reserved') throw new Oops('They already have a seat at that one.')
  if (await seatsTaken(s, to, env, b.person_id) >= to.seats) throw new Oops('That edition is full.')
  // Close the old one first; if two taps race, only one of them gets a row back
  const closed = await s.set('bookings', { id: b.id, status: b.status }, { status: 'moved' })
  if (!closed.length) throw new Oops('That has already been moved.')
  if (there) await s.set('bookings', { id: there.id }, { status: 'released' })
  const fresh = await s.add('bookings', { ...termsOf(to, await one(s, 'people', { id: b.person_id })), organiser_id: b.organiser_id, edition_id: to.id, person_id: b.person_id, status: 'reserved', started_at: env.now, moved_from: b.id, share: b.share })
  await s.set('payments', { booking_id: b.id, status: 'paid' }, { booking_id: fresh.id })
  if (!(await one(s, 'passes', { edition_id: to.id, person_id: b.person_id }))) await s.add('passes', { organiser_id: b.organiser_id, edition_id: to.id, person_id: b.person_id })
}

// What someone booked under stays theirs, whatever changes on the edition later
const priceFor = (ed: Row, p: Row | null) => (p?.status === 'attended' && ed.member_price_kobo ? ed.member_price_kobo : ed.price_kobo)
const termsOf = (ed: Row, p: Row | null) => ({ price_kobo: priceFor(ed, p), deposit_kobo: Math.min(ed.deposit_kobo, priceFor(ed, p)), half_days: ed.half_days, move_days: ed.move_days, full_days: ed.full_days })

/* ─────────── The guest's own page ─────────── */
async function me(s: Store, token: string) {
  const p = text(token, 80).length >= 16 ? await one(s, 'people', { token: text(token, 80) }) : null
  if (!p) throw new Oops("This link isn't one of ours. Check that you copied all of it.")
  return p
}

async function current(s: Store, p: Row, env: Env) {
  const w = { organiser_id: p.organiser_id, person_id: p.id }
  const [eds, planned, passes, bookings] = await Promise.all([s.all('editions', { organiser_id: p.organiser_id, status: 'open' }), s.all('editions', { organiser_id: p.organiser_id, status: 'planned' }), s.all('passes', w), s.all('bookings', w)])
  const coming = eds.filter(e => e.date >= env.today && e.stage !== 'done').sort((a, b) => a.date.localeCompare(b.date))
  // Dates we've announced count as somewhere to go instead, though nobody can pay for them yet
  const dates = [...coming, ...planned.filter(e => e.date > env.today)].sort((a, b) => a.date.localeCompare(b.date))
  const booking = (ed: Row) => bookings.find(b => b.edition_id === ed.id && b.status === 'reserved') || bookings.find(b => b.edition_id === ed.id && b.status === 'started') || null
  const pass = (ed: Row) => passes.find(x => x.edition_id === ed.id) || null
  // Their next seat first, then an invitation they haven't put off, then the next edition if they've been before
  const ed = coming.find(e => booking(e)?.status === 'reserved')
    || coming.find(e => pass(e) && !pass(e)!.answer)
    || (p.status === 'attended' ? coming.find(e => !pass(e)?.answer) : null) || null
  return { ed, pass: ed ? pass(ed) : null, booking: ed ? booking(ed) : null, coming, dates, passes }
}

// No opening day set means seats aren't open yet, so showing an edition early never sells it by accident
const shut = (opens: string | null, today: string) => !opens || opens > today
const whenOpen = (opens: string | null) => opens ? `Seats open on ${longDate(opens)}.` : "Seats aren't open yet."
const opensOn = (p: Row, pass: Row | null, ed: Row) => (p.status === 'attended' || pass?.invited_by ? ed.opens_members : ed.opens_waitlist) || null

export async function guestView(s: Store, token: string, env: Env) {
  const p = await me(s, token)
  const { ed, pass, booking, coming, dates } = await current(s, p, env)
  const base = { card: { name: p.name, work: p.work, story: p.story || p.work }, first: first(p.name), member: p.status === 'attended', stopped: !!p.no_invites, tonight: await tonightFor(s, p, env), ...(await extrasFor(s, p, env)) }
  const list = (es: Row[]) => es.map(e => ({ id: e.id, theme: e.theme, date: e.date, venue: e.venue }))
  if (!ed) return { ...base, edition: null, next: list(coming), dates: list(dates) }

  const from = pass?.invited_by ? await one(s, 'people', { id: pass.invited_by }) : null
  const reserved = booking?.status === 'reserved' ? booking : null
  const paid = reserved ? paidOn(await s.all('payments', { booking_id: reserved.id }), reserved.id) : 0
  const terms = reserved || termsOf(ed, p)
  const opens = opensOn(p, pass, ed)
  const later = coming.filter(e => e.date > ed.date)
  const given = p.status === 'attended' ? (await s.all('passes', { edition_id: ed.id, invited_by: p.id })) : []
  const names = await Promise.all(given.map(async g => {
    const who = await one(s, 'people', { id: g.person_id })
    const seat = (await s.all('bookings', { edition_id: ed.id, person_id: g.person_id })).some(b => b.status === 'reserved')
    return { name: who?.name || '', coming: seat }
  }))
  const dl = deadlines(ed.date, terms as any)
  return {
    ...base,
    edition: { id: ed.id, theme: ed.theme, about: ed.about, date: ed.date, doors: ed.doors, dinner: ed.dinner, venue: ed.venue, price: terms.price_kobo, deposit: terms.deposit_kobo, guest_price: ed.price_kobo, mains: ed.mains || [], serving: ed.serving, seats: ed.seats },
    from: from ? { name: from.name, line: pass!.line } : null,
    opens: shut(opens, env.today) ? opens || 'soon' : null,
    full: !reserved && await seatsTaken(s, ed, env, p.id) >= ed.seats,
    deadlines: dl, least: leastNow(terms as any, paid, ed.date, env.today), hasEmail: !!p.email,
    booking: reserved ? {
      paid, ...standing(reserved as any, paid, ed.date, env.today), answered: !!reserved.share, prepared: !!(reserved.topic || reserved.ask || reserved.prepared),
      topic: reserved.topic, ask: reserved.ask,
      canMove: !reserved.moved_from && env.today <= dl.move && later.length > 0, main: reserved.main, diet: reserved.diet, canChoose: env.today <= dl.full, share: reserved.share, passLeft: Math.max(0, Math.max(ed.price_kobo, reserved.price_kobo) - paid), canGive: env.today <= ed.date && !reserved.arrived_at,
    } : null,
    give: p.status === 'attended' && !shut(opens, env.today) ? { left: Math.max(0, ed.guests_each - given.length), given: names } : null,
    next: list(later), dates: list(dates.filter(e => e.date > ed.date)),
  }
}

/** Starts a payment: the first one reserves the seat, later ones count towards the balance. */
export async function startPayment(s: Store, b: Row, env: Env) {
  const p = await me(s, b.token)
  const { ed, pass, booking } = await current(s, p, env)
  if (!ed || p.no_invites) throw new Oops('There is no seat to pay for just now.')
  const reserved = booking?.status === 'reserved' ? booking : null
  if (!reserved) {
    const opens = opensOn(p, pass, ed)
    if (shut(opens, env.today)) throw new Oops(whenOpen(opens))
    if (await seatsTaken(s, ed, env, p.id) >= ed.seats) throw new Oops('Every seat has just been taken.')
  }
  const email = text(b.email, 200).toLowerCase() || p.email
  if (!goodEmail(email)) throw new Oops('Add your email, so we can send your receipt.')

  const terms = (reserved || termsOf(ed, p)) as any
  const paid = reserved ? paidOn(await s.all('payments', { booking_id: reserved.id }), reserved.id) : 0
  const left = terms.price_kobo - paid, least = leastNow(terms, paid, ed.date, env.today), amount = Math.round(Number(b.amount_kobo))
  if (left <= 0) throw new Oops("You've paid for your seat in full.")
  if (!Number.isFinite(amount) || amount < least) throw new Oops(`The least you can pay today is ₦${(least / 100).toLocaleString('en-NG')}.`)
  if (amount > left) throw new Oops(`That's more than the ₦${(left / 100).toLocaleString('en-NG')} left to pay.`)

  if (email !== p.email) await s.set('people', { id: p.id }, { email })
  let bk = booking
  if (!bk) bk = await s.add('bookings', { ...termsOf(ed, p), organiser_id: p.organiser_id, edition_id: ed.id, person_id: p.id, status: 'started', started_at: env.now })
  else if (!reserved) await s.set('bookings', { id: bk.id, status: 'started' }, { ...termsOf(ed, p), started_at: env.now })
  const reference = 'n2e-' + env.code(20)
  await s.add('payments', { organiser_id: p.organiser_id, booking_id: bk.id, amount_kobo: amount, fee_kobo: cardFee(amount), reference, status: 'pending' })
  return { url: await env.pay.start({ email, amount: amount + cardFee(amount), reference, token: p.token }), reference }
}

/** Paystack says a payment went through. Safe to call any number of times. */
export async function settle(s: Store, reference: string, env: Env) {
  const pay = await one(s, 'payments', { reference: text(reference, 80) })
  if (!pay) return 'unknown'
  if (pay.status === 'paid') return 'paid'
  const got = await env.pay.check(pay.reference)
  if (!got.ok) return 'pending'
  if (got.amount !== pay.amount_kobo + pay.fee_kobo) { console.error('Amount mismatch', reference, got.amount); return 'mismatch' }
  const mine = await s.set('payments', { id: pay.id, status: 'pending' }, { status: 'paid', paid_at: env.now })
  if (!mine.length) return 'paid' // another call got here first
  await s.set('bookings', { id: pay.booking_id, status: 'started' }, { status: 'reserved' })
  const bk = await one(s, 'bookings', { id: pay.booking_id })
  if (bk) {
    await s.set('people', { id: bk.person_id, status: 'waitlist' }, { status: 'invited' })
    // The seat was let go or moved while they were still paying: the money follows them to wherever they are now
    if (bk.status === 'released' || bk.status === 'moved') {
      const theirs = await s.all('bookings', { person_id: bk.person_id })
      const now = theirs.find(x => x.moved_from === bk.id && x.status === 'reserved')
        || theirs.find(x => x.edition_id === bk.edition_id && x.id !== bk.id && ['started', 'reserved'].includes(x.status))
      if (now) {
        await s.set('payments', { id: pay.id }, { booking_id: now.id })
        await s.set('bookings', { id: now.id, status: 'started' }, { status: 'reserved' })
      } else await s.set('bookings', { id: bk.id }, { status: 'reserved' })
    }
  }
  return 'paid'
}

async function mySeat(s: Store, token: string, env: Env) {
  const p = await me(s, token), c = await current(s, p, env)
  if (c.booking?.status !== 'reserved' || !c.ed) throw new Oops("You don't have a seat reserved yet.")
  return { p, ed: c.ed, b: c.booking, coming: c.coming }
}

export async function saveAnswers(s: Store, a: Row, env: Env) {
  const { p, b } = await mySeat(s, a.token, env)
  if (!['all', 'work', 'none'].includes(a.share)) throw new Oops('Choose what the people you sit with can see.')
  // Their words are kept as they wrote them. If the host has summarised them, the summary stays.
  const story = text(a.work) || p.story || p.work
  await s.set('people', { id: p.id }, { story, work: p.work && p.work !== p.story ? p.work : story, help: text(a.help) || p.help, meet: text(a.meet) || p.meet })
  await s.set('bookings', { id: b.id }, { share: a.share, ...(a.diet != null ? { diet: text(a.diet, 200) } : {}) })
}

/** What they'd like for dinner. It closes when everything is due, so the kitchen has it in time. */
export async function chooseMain(s: Store, a: Row, env: Env) {
  const { ed, b } = await mySeat(s, a.token, env)
  if (env.today > deadlines(ed.date, b as any).full) throw new Oops('The kitchen has the orders now. Send Sam a message and he will see what he can do.')
  if (ed.serving !== 'choose') { await s.set('bookings', { id: b.id }, { diet: text(a.diet, 200) }); return } // a buffet: only what they don't eat
  if (!(ed.mains || []).some((m: Row) => m.name === a.main)) throw new Oops('Choose one from the menu.')
  await s.set('bookings', { id: b.id }, { main: a.main, diet: text(a.diet, 200) })
}

export async function savePrepared(s: Store, a: Row, env: Env) {
  const { p, b } = await mySeat(s, a.token, env)
  await s.set('bookings', { id: b.id }, { topic: text(a.topic), ask: text(a.ask), prepared: true })
  await noteTopic(s, p, a.topic, b.id)
}

/** "Easter doesn't work for me": a later edition, not sure yet, or no more invitations. */
export async function notThisTime(s: Store, a: Row, env: Env) {
  const p = await me(s, a.token), { ed, pass, booking, dates } = await current(s, p, env)
  if (booking?.status === 'reserved') throw new Oops(`You have a seat reserved. Use "Something's come up" instead.`)
  if (a.answer === 'stop') { await s.set('people', { id: p.id }, { no_invites: true }); return }
  if (!ed) return
  const later = dates.find(e => e.id === a.answer && e.date > ed.date)
  const answer = later ? 'later' : 'unsure'
  if (pass) await s.set('passes', { id: pass.id }, { answer, later_id: later?.id || null })
  else await s.add('passes', { organiser_id: p.organiser_id, edition_id: ed.id, person_id: p.id, answer, later_id: later?.id || null })
}

/** They changed their mind and want the invitation back. */
export async function comeBack(s: Store, a: Row) {
  const p = await me(s, a.token)
  if (p.no_invites) await s.set('people', { id: p.id }, { no_invites: false })
  for (const x of await s.all('passes', { person_id: p.id })) if (x.answer) await s.set('passes', { id: x.id }, { answer: '', later_id: null })
}

export async function moveMine(s: Store, a: Row, env: Env) {
  const { ed, b, coming } = await mySeat(s, a.token, env)
  const d = deadlines(ed.date, b as any)
  if (b.moved_from) throw new Oops("You've moved your money once already. You can still give your seat to a friend.")
  if (env.today > d.move) throw new Oops(`The last day to move was ${longDate(d.move)}. You can still give your seat to a friend.`)
  if (!coming.some(e => e.id === a.edition_id)) throw new Oops('Choose an edition that is still to come.')
  await moveTo(s, b, a.edition_id, env)
}

// Finds or adds the person someone named. Never hands out the link of a person we already know.
async function named(s: Store, by: Row, a: Row, env: Env) {
  const name = text(a.name, 120), phone = env.phone(a.phone)
  if (!name) throw new Oops('Add their name.')
  if (!phone) throw new Oops("That phone number doesn't look right.")
  if (phone === by.phone) throw new Oops("That's your own number.")
  const known = await one(s, 'people', { organiser_id: by.organiser_id, phone })
  if (known) return { who: known, isNew: false }
  return { who: await s.add('people', { organiser_id: by.organiser_id, name, phone, status: 'invited', came_through: by.name }), isNew: true }
}

/** A member gives a seat to someone new, in their own words. */
export async function giveSeat(s: Store, a: Row, env: Env) {
  const p = await me(s, a.token), { ed, pass } = await current(s, p, env)
  if (!ed || p.status !== 'attended') throw new Oops("You can't invite anyone just now.")
  const opens = opensOn(p, pass, ed)
  if (shut(opens, env.today)) throw new Oops(whenOpen(opens))
  const line = text(a.line, 220)
  if (!line) throw new Oops('Tell them why you thought of them.')
  if ((await s.all('passes', { edition_id: ed.id, invited_by: p.id })).length >= ed.guests_each) throw new Oops("You've invited everyone you can for this one.")
  const { who, isNew } = await named(s, p, a, env)
  if (who.no_invites || await one(s, 'passes', { edition_id: ed.id, person_id: who.id }) || who.status === 'attended') throw new Oops('They already know about this one, so invite someone new.')
  await s.add('passes', { organiser_id: p.organiser_id, edition_id: ed.id, person_id: who.id, invited_by: p.id, line, sent_at: isNew ? env.now : null })
  return { name: first(who.name), phone: who.phone, token: isNew ? who.token : null, line, from: first(p.name) }
}

/** Someone who can't come gives their paid seat to a friend. */
export async function passOn(s: Store, a: Row, env: Env) {
  const { p, ed, b } = await mySeat(s, a.token, env)
  if (b.arrived_at) throw new Oops("You're already in, so the seat is yours.")
  const { who, isNew } = await named(s, p, a, env)
  const theirs = (await s.all('bookings', { edition_id: ed.id, person_id: who.id })).find(x => ['started', 'reserved'].includes(x.status))
  if (theirs?.status === 'reserved') throw new Oops('They already have a seat for this one.')
  if (who.no_invites) throw new Oops("We can't write to that person. Try someone else.")
  if (theirs) await s.set('bookings', { id: theirs.id }, { status: 'released' })
  const done = await s.set('bookings', { id: b.id, person_id: p.id, status: 'reserved' }, { person_id: who.id, ...(who.status !== 'attended' && b.price_kobo < ed.price_kobo ? { price_kobo: ed.price_kobo } : {}), share: '', topic: '', ask: '', prepared: false, later_topic: '', mission: null, main: '', diet: '' })
  if (!done.length) throw new Oops('That seat has already been passed on.')
  const pass = await one(s, 'passes', { edition_id: ed.id, person_id: who.id })
  if (pass) await s.set('passes', { id: pass.id }, { answer: '', later_id: null })
  else await s.add('passes', { organiser_id: p.organiser_id, edition_id: ed.id, person_id: who.id, invited_by: p.id, line: '', sent_at: isNew ? env.now : null })
  if (who.status === 'waitlist') await s.set('people', { id: who.id }, { status: 'invited' })
  return { name: first(who.name), phone: who.phone, token: isNew ? who.token : null, from: first(p.name) }
}

export { addDays }

/** Anyone may ask to come. A number we know is never added again, and the answer never says whether we knew it. */
async function askIn(s: Store, b: Row, env: Env) {
  const name = text(b.name, 120), phone = env.phone(b.phone)
  if (b.website) return { ok: true } // a box people can't see; only robots fill it
  if (!name) throw new Oops('Add your name.')
  if (!phone) throw new Oops("That phone number doesn't look right.")
  const org = await one(s, 'organisers', { name: 'Nice2Meetya!' })
  if (!org) throw new Oops("We can't take requests just now.")
  const all = await s.all('people', { organiser_id: org.id }), hour = Date.parse(env.now) - 3600000
  if (all.filter(p => p.asked_at && Date.parse(p.asked_at) > hour).length >= 60) throw new Oops("We've had a lot of requests. Please try again in an hour.")
  const known = all.find(p => p.phone === phone)
  if (known) await s.set('people', { id: known.id }, { asked_at: env.now })
  else await s.add('people', { organiser_id: org.id, name, phone, work: text(b.work), story: text(b.work), came_through: b.been ? 'Says they have been before' : text(b.through, 120), status: 'waitlist', asked_at: env.now })
  return { ok: true }
}

export async function guestAction(s: Store, b: Row, env: Env) {
  let extra: Row = {}
  switch (b.action) {
    case 'load': break
    case 'next': { // the front page: a theme and a date, only once the host has shown them
      const org = await one(s, 'organisers', { name: 'Nice2Meetya!' }), e = org && (await s.all('editions', { organiser_id: org.id, status: 'open' })).filter(x => x.date >= env.today && x.stage !== 'done').sort((a, c) => a.date.localeCompare(c.date))[0]
      return { next: e ? { theme: e.theme, date: e.date, days: daysBetween(env.today, e.date) } : null }
    }
    case 'ask_in': return await askIn(s, b, env)
    case 'screen': return await screenView(s, b.key, env) // the room's screen; opens nothing but that evening
    case 'pay': return await startPayment(s, b, env)
    case 'check': { // back from Paystack; the reference must belong to this page's owner
      const p = await me(s, b.token), pay = await one(s, 'payments', { reference: text(b.reference, 80) })
      const bk = pay && await one(s, 'bookings', { id: pay.booking_id })
      extra = { payment: bk?.person_id === p.id ? await settle(s, b.reference, env) : 'unknown' }
      break
    }
    case 'answers': await saveAnswers(s, b, env); break
    case 'dinner': await chooseMain(s, b, env); break
    case 'prepare': await savePrepared(s, b, env); break
    case 'not_now': await notThisTime(s, b, env); break
    case 'come_back': await comeBack(s, b); break
    case 'move': await moveMine(s, b, env); break
    case 'give': extra = { gave: await giveSeat(s, b, env) }; break
    case 'pass_on': extra = { gave: await passOn(s, b, env) }; break
    default: {
      const p = await me(s, b.token)
      if (!(await eveningGuest(s, p, b, env)) && !(await yearGuest(s, p, b, env))) throw new Oops('Unknown action')
    }
  }
  return { ...(await guestView(s, b.token, env)), ...extra }
}

export async function hostAction(s: Store, org: string, b: Row, env: Env) {
  let extra: Row = {}
  switch (b.action) {
    case 'overview': break
    case 'save_edition': extra = await saveEdition(s, org, b.edition || {}); break
    case 'invite': await invite(s, org, b.edition_id, Array.isArray(b.person_ids) ? b.person_ids.slice(0, 1000) : []); break
    case 'mark_sent': await markSent(s, org, b.pass_id, env.now); break
    case 'release': await release(s, org, b.booking_id); break
    case 'move': await hostMove(s, org, b.booking_id, b.edition_id, env); break
    default: if (!(await eveningHost(s, org, b, env)) && !(await yearHost(s, org, b, env)) && !(await crewHost(s, org, b, env)) && !(await historyHost(s, org, b, env))) throw new Oops('Unknown action')
  }
  return { ...(await hostOverview(s, org)), ...extra }
}
