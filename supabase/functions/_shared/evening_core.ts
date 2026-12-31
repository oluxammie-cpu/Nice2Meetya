// The evening: arriving, the two small tables, the closing question, and who met whom.
import { Oops, text, one, type Row, type Store, type Env } from './core.ts'
import { nameOf, longDate } from './terms.ts'

/* ─────────── What goes with the theme ─────────── */
export const PARTS = ['doors', 'tables', 'topics', 'pairs', 'dinner', 'closing']
const LINKS: Row = { playlist: 'playlist', menti: 'Mentimeter voting', menti_present: 'Mentimeter presenter', menti_embed: 'Mentimeter results', afterroom: 'after-room' }
export function cleanLinks(l: Row) {
  const out: Row = {}
  for (const [k, name] of Object.entries(LINKS)) {
    let v = text(l?.[k], 500)
    if (!v) continue
    if (/^[a-z0-9-]+(\.[a-z0-9-]+)+(\/|$)/i.test(v)) v = 'https://' + v
    if (!/^https:\/\/[^\s"'<>]+$/i.test(v)) throw new Oops(`The ${name} link doesn't look right. Copy it again, all of it.`)
    out[k] = v
  }
  return out
}
export function cleanKit(k: Row) {
  const list = (v: unknown) => (Array.isArray(v) ? v : [])
  return {
    first: text(k.first), second: text(k.second), notes: Object.fromEntries(PARTS.map(p => [p, text(k.notes?.[p], 1500)]).filter(x => x[1])),
    pairs: list(k.pairs).map((p: unknown) => list(p).map(x => text(x, 60))).filter(p => p.length === 2 && p[0] && p[1]).slice(0, 12),
    spies: list(k.spies).map((m: Row) => ({ title: text(m?.title, 60), brief: text(m?.brief, 500) })).filter(m => m.title && m.brief).slice(0, 6),
  }
}

/* ─────────── Putting people into groups ─────────── */
const key = (a: string, b: string) => (a < b ? a + b : b + a)

/** Splits people into k even groups, swapping them round until no swap makes it better. Lower scores are better. */
export function arrange(ids: string[], k: number, pair: (a: string, b: string) => number, alone: (id: string, group: number) => number = () => 0) {
  const total = (g: string[], no: number) => g.reduce((t, a, i) => t + alone(a, no) + g.slice(i + 1).reduce((u, b) => u + pair(a, b), 0), 0)
  let best: string[][] = [], score = Infinity
  for (let go = 0; go < 6; go++) {
    const mixed = ids.map(id => [Math.random(), id] as const).sort((a, b) => a[0] - b[0]).map(x => x[1])
    const g: string[][] = Array.from({ length: k }, () => [])
    mixed.forEach((id, i) => g[i % k].push(id))
    for (let moved = true, n = 0; moved && n < 40; n++) {
      moved = false
      for (let a = 0; a < k; a++) for (let b = a + 1; b < k; b++) for (let i = 0; i < g[a].length; i++) for (let j = 0; j < g[b].length; j++) {
        const was = total(g[a], a) + total(g[b], b)
        ;[g[a][i], g[b][j]] = [g[b][j], g[a][i]]
        if (total(g[a], a) + total(g[b], b) < was - 1e-9) moved = true
        else [g[a][i], g[b][j]] = [g[b][j], g[a][i]]
      }
    }
    const now = g.reduce((t, x, no) => t + total(x, no), 0)
    if (now < score) { score = now; best = g.map(x => [...x]) }
  }
  return best
}

// Enough tables for everyone who has booked, but never so many that a table has two people at it
export const tableCount = (here: number, booked: number) => Math.max(1, Math.min(Math.round(booked / 5), Math.floor(here / 3)))

async function scoring(s: Store, ed: Row, round: number, here: Row[]) {
  const [seats, passes, people] = await Promise.all([s.all('seats', { organiser_id: ed.organiser_id }), s.all('passes', { edition_id: ed.id }), s.all('people', { organiser_id: ed.organiser_id })])
  const sat = new Map<string, number>(), rooms = new Map<string, string[]>()
  for (const x of seats) {
    if (x.edition_id === ed.id && x.round === round) continue
    const r = `${x.edition_id}/${x.round}/${x.table_no}`
    rooms.set(r, [...(rooms.get(r) || []), x.person_id])
  }
  for (const [r, ids] of rooms) ids.forEach((a, i) => ids.slice(i + 1).forEach(b => sat.set(key(a, b), (sat.get(key(a, b)) || 0) + (r.startsWith(ed.id) ? 4 : 2))))
  const brought = new Set(passes.filter(p => p.invited_by).map(p => key(p.invited_by, p.person_id)))
  const old = new Set(people.filter(p => p.status === 'attended').map(p => p.id))
  const topics: string[] = ed.table_topics || [], wants = new Map(here.map(b => [b.person_id, topics.indexOf(b.later_topic)]))
  return {
    // The member who invited someone sits with them first and introduces them, then they part. New faces are spread out.
    pair: (a: string, b: string) => (sat.get(key(a, b)) || 0) + (brought.has(key(a, b)) ? (round === 1 ? -9 : 9) : 0) + (old.has(a) === old.has(b) ? 0.5 : 0),
    alone: (id: string, group: number) => (round === 2 && topics.length > 1 && wants.get(id)! >= 0 && wants.get(id) !== group ? 7 : 0),
  }
}

async function draw(s: Store, ed: Row, round: number) {
  const booked = (await s.all('bookings', { edition_id: ed.id })).filter(b => b.status === 'reserved'), here = booked.filter(b => b.arrived_at)
  if (here.length < 4) throw new Oops('Wait until at least four people are in.')
  const topics: string[] = ed.table_topics || []
  const k = round === 2 && topics.length > 1 ? Math.min(topics.length, Math.floor(here.length / 3) || 1) : tableCount(here.length, booked.length)
  const { pair, alone } = await scoring(s, ed, round, here)
  const tables = arrange(here.map(b => b.person_id), k, pair, alone)
  await s.drop('seats', { edition_id: ed.id, round })
  for (const [i, ids] of tables.entries()) for (const id of ids) await s.add('seats', { organiser_id: ed.organiser_id, edition_id: ed.id, person_id: id, round, table_no: i + 1 })
}

const ROUND: Row = { tables: 1, topics: 2 }

/** Someone who comes in after the tables are drawn takes the spare seat that suits them best. */
async function arrive(s: Store, ed: Row, b: Row, env: Env) {
  if (b.arrived_at) return
  if (!ed.stage) await s.set('editions', { id: ed.id, stage: '' }, { stage: 'doors', stage_at: env.now })
  await s.set('bookings', { id: b.id }, { arrived_at: env.now })
  const round = ROUND[ed.stage]
  if (!round) return
  const now = await s.all('seats', { edition_id: ed.id, round })
  if (!now.length || now.some(x => x.person_id === b.person_id)) return
  const nos = [...new Set(now.map(x => x.table_no))], { pair, alone } = await scoring(s, ed, round, [b])
  const cost = (no: number) => { const at = now.filter(x => x.table_no === no); return at.length * 5 + alone(b.person_id, no - 1) + at.reduce((t, x) => t + pair(b.person_id, x.person_id), 0) }
  await s.add('seats', { organiser_id: ed.organiser_id, edition_id: ed.id, person_id: b.person_id, round, table_no: nos.sort((x, y) => cost(x) - cost(y))[0] })
}

/* ─────────── The host ─────────── */
export async function eveningHost(s: Store, org: string, b: Row, env: Env) {
  const mine = async () => { const e = await one(s, 'editions', { id: b.edition_id, organiser_id: org }); if (!e) throw new Oops('That edition is not on your list.'); return e }
  const to = (ed: Row, stage: string) => s.set('editions', { id: ed.id }, { stage, stage_at: env.now, notice: '', pair_no: 0, menti_on: false, timer_ends_at: null })
  switch (b.action) {
    case 'table_topics': { const ed = await mine(); await s.set('editions', { id: ed.id }, { table_topics: [...new Set((Array.isArray(b.topics) ? b.topics : []).map((t: unknown) => text(t, 80)).filter(Boolean))].slice(0, 6) }); return true }
    case 'arrived': {
      const ed = await mine(), bk = await one(s, 'bookings', { id: b.booking_id, edition_id: ed.id, status: 'reserved' })
      if (!bk) throw new Oops('That seat is no longer reserved.')
      if (b.here) await arrive(s, ed, bk, env)
      else { await s.set('bookings', { id: bk.id }, { arrived_at: null, mission: null }); await s.drop('seats', { edition_id: ed.id, person_id: bk.person_id }) }
      return true
    }
    case 'draw': { const ed = await mine(), round = b.round === 2 ? 2 : 1; await draw(s, ed, round); await to(ed, round === 2 ? 'topics' : 'tables'); return true }
    case 'stage': { const ed = await mine(); 
      if (!PARTS.includes(b.stage)) throw new Oops('Unknown action')
      if (ROUND[b.stage] && !(await s.all('seats', { edition_id: ed.id, round: ROUND[b.stage] })).length) throw new Oops("Those tables haven't been drawn yet.")
      if (b.stage === 'pairs' && !ed.kit?.pairs?.length) throw new Oops('Add some This or That pairs first.')
      await to(ed, b.stage); return true
    }
    case 'kit': { const ed = await mine(); await s.set('editions', { id: ed.id }, { kit: cleanKit(b.kit || {}) }); return true }
    case 'links': { const ed = await mine(); await s.set('editions', { id: ed.id }, { links: cleanLinks(b.links || {}) }); return true }
    case 'menti': { const ed = await mine(); if (b.on && !ed.links?.menti) throw new Oops('Add the Mentimeter voting link first.'); await s.set('editions', { id: ed.id }, { menti_on: !!b.on }); return true }
    case 'timer': { const ed = await mine(), m = Math.round(Number(b.minutes)); await s.set('editions', { id: ed.id }, { timer_ends_at: m > 0 && m <= 180 ? new Date(Date.parse(env.clock || env.now) + m * 60000).toISOString() : null }); return true }
    case 'pair': { const ed = await mine(), n = Math.round(Number(b.no)); if (n >= 0 && n < (ed.kit?.pairs?.length || 0)) await s.set('editions', { id: ed.id }, { pair_no: n }); return true }
    case 'notice': { const ed = await mine(); await s.set('editions', { id: ed.id }, { notice: text(b.notice, 160) }); return true }
    case 'missions': { // one person each; members first, since they know how it goes
      const ed = await mine(), here = (await s.all('bookings', { edition_id: ed.id, status: 'reserved' })).filter(x => x.arrived_at), n = ed.kit?.spies?.length || 0
      if (!n) throw new Oops('Add some spy missions first.')
      const old = new Set((await s.all('people', { organiser_id: org, status: 'attended' })).map(p => p.id)), taken = new Set(here.map(x => x.mission))
      const free = here.filter(x => x.mission == null).map(x => [old.has(x.person_id) ? 0 : 1, Math.random(), x] as const).sort((x, y) => x[0] - y[0] || x[1] - y[1]).map(x => x[2])
      for (let i = 0; i < n; i++) if (!taken.has(i)) { const x = free.shift(); if (x) await s.set('bookings', { id: x.id }, { mission: i }) }
      return true
    }
    case 'ask_read': await s.set('bookings', { id: b.booking_id, organiser_id: org }, { ask_read: !!b.read }); return true
    case 'end': {
      const ed = await mine()
      if (ed.stage === 'done') return true
      const label = nameOf(ed as any)
      // A night spent at one long table: everyone there sat together
      if (!(await s.all('seats', { edition_id: ed.id })).length) for (const bk of await s.all('bookings', { edition_id: ed.id, status: 'reserved' })) if (bk.arrived_at) await s.add('seats', { organiser_id: org, edition_id: ed.id, person_id: bk.person_id, round: 1, table_no: 1 })
      for (const bk of await s.all('bookings', { edition_id: ed.id, status: 'reserved' })) {
        if (!bk.arrived_at) continue
        const p = await one(s, 'people', { id: bk.person_id }), been = p?.attended || []
        if (p && !been.some((a: Row) => a.date === ed.date)) await s.set('people', { id: p.id }, { status: 'attended', attended: [...been, { label, date: ed.date }] })
      }
      await to(ed, 'done'); return true
    }
  }
  return false
}

/* ─────────── The guest ─────────── */
async function theirs(s: Store, p: Row, env: Env) {
  const eds = (await s.all('editions', { organiser_id: p.organiser_id, status: 'open' })).filter(e => e.stage !== 'done' && (e.stage || e.date === env.today))
  for (const ed of eds) { const b = await one(s, 'bookings', { edition_id: ed.id, person_id: p.id, status: 'reserved' }); if (b) return { ed, b } }
  return null
}

export async function tonightFor(s: Store, p: Row, env: Env) {
  const t = await theirs(s, p, env)
  if (!t) return null
  const { ed, b } = t, name = async (id: string) => (await one(s, 'people', { id }))?.name || ''
  const base = { stage: ed.stage || 'doors', here: !!b.arrived_at, name: nameOf(ed as any), venue: ed.venue, topics: (ed.table_topics || []).length > 1 ? ed.table_topics : [], later: b.later_topic, notice: ed.notice || '', menti: ed.menti_on ? ed.links?.menti || null : null, afterroom: ed.stage === 'closing' ? ed.links?.afterroom || null : null }
  if (!b.arrived_at) return base
  const round = ROUND[ed.stage], seats = round ? await s.all('seats', { edition_id: ed.id, round }) : [], mine = seats.find(x => x.person_id === p.id)
  const table = mine ? { no: mine.table_no, topic: round === 2 ? (ed.table_topics || [])[mine.table_no - 1] || '' : '', people: (await Promise.all(seats.filter(x => x.table_no === mine.table_no && x.person_id !== p.id).map(x => name(x.person_id)))).sort() } : null
  const spy = !['closing'].includes(ed.stage) && b.mission != null ? ed.kit?.spies?.[b.mission] || null : null
  const question = round === 1 ? ed.kit?.first || '' : round === 2 && !table?.topic ? ed.kit?.second || '' : ''
  if (ed.stage !== 'closing') return { ...base, table, spy, question }
  const answered = (await s.all('wishes', { edition_id: ed.id, person_id: p.id })).length > 0
  const room = answered ? [] : await Promise.all((await s.all('bookings', { edition_id: ed.id, status: 'reserved' })).filter(x => x.arrived_at && x.person_id !== p.id).map(async x => ({ id: x.person_id, name: await name(x.person_id) })))
  return { ...base, table, answered, room: room.sort((a, b) => a.name.localeCompare(b.name)) }
}

/** What the room's screen shows. Its key opens this and nothing else. */
export async function screenView(s: Store, k: unknown, env: Env) {
  const ed = text(k, 80).length >= 16 ? await one(s, 'editions', { screen_key: text(k, 80) }) : null
  if (!ed) throw new Oops("This screen link isn't one of ours.")
  const stage = ed.stage || 'doors', round = ROUND[stage], pairs = ed.kit?.pairs || [], base = { stage, name: nameOf(ed as any), about: ed.about, notice: ed.notice || '', ends: ed.timer_ends_at }
  if (ed.menti_on && ed.links?.menti) return { ...base, menti: ed.links.menti, embed: ed.links.menti_embed || null }
  if (round) {
    const seats = await s.all('seats', { edition_id: ed.id, round }), nos = [...new Set(seats.map(x => x.table_no))].sort((a, b) => a - b)
    const tables = await Promise.all(nos.map(async no => ({ no, topic: round === 2 ? (ed.table_topics || [])[no - 1] || '' : '', people: (await Promise.all(seats.filter(x => x.table_no === no).map(async x => (await one(s, 'people', { id: x.person_id }))?.name || ''))).sort() })))
    return { ...base, tables, question: round === 1 ? ed.kit?.first || '' : tables.some(t => t.topic) ? '' : ed.kit?.second || '' }
  }
  if (stage === 'pairs') return { ...base, pair: pairs[ed.pair_no] || null, no: ed.pair_no + 1, of: pairs.length }
  if (stage === 'done') { const next = (await s.all('editions', { organiser_id: ed.organiser_id, status: 'open' })).filter(e => e.date > ed.date).sort((a, b) => a.date.localeCompare(b.date))[0]; return { ...base, afterroom: ed.links?.afterroom || null, next: next ? longDate(next.date) + (next.theme ? `: ${next.theme}` : '') : '' } }
  return base
}

const WHAT = ['touch', 'business', 'advice', 'referral']

/** The people they sat with at evenings that have ended, showing only what each one agreed to. */
async function met(s: Store, p: Row) {
  const mine = await s.all('seats', { person_id: p.id }), found = new Map<string, Row>()
  for (const at of mine) {
    const ed = await one(s, 'editions', { id: at.edition_id })
    if (ed?.stage !== 'done') continue
    for (const x of await s.all('seats', { edition_id: ed.id, round: at.round, table_no: at.table_no })) {
      if (x.person_id === p.id) continue
      const b = await one(s, 'bookings', { edition_id: ed.id, person_id: x.person_id, status: 'reserved' })
      if (!b || !['all', 'work'].includes(b.share)) continue
      const had = found.get(x.person_id)
      if (!had || ed.date >= had.date) found.set(x.person_id, { date: ed.date, evening: nameOf(ed as any), share: b.share })
    }
  }
  const bonds = await s.all('bonds', { person_id: p.id })
  const list = await Promise.all([...found].map(async ([id, f]) => {
    const o = await one(s, 'people', { id })
    return o && { id, name: o.name, work: o.work, phone: f.share === 'all' ? o.phone : null, evening: f.evening, date: f.date, what: bonds.find(x => x.other_id === id)?.what || '' }
  }))
  return list.filter(Boolean).sort((a, b) => b!.date.localeCompare(a!.date) || a!.name.localeCompare(b!.name))
}

export async function extrasFor(s: Store, p: Row, env: Env) {
  const cups = await s.all('coffee_people', { person_id: p.id })
  let coffee = null
  for (const c of cups) {
    const it = await one(s, 'coffees', { id: c.coffee_id })
    if (!it?.date || !it.place || it.date < env.today) continue
    const others = (await s.all('coffee_people', { coffee_id: it.id })).filter(x => x.person_id !== p.id && x.answer !== 'no')
    coffee = { id: it.id, date: it.date, time: it.at_time, place: it.place, answer: c.answer, people: await Promise.all(others.map(async x => text((await one(s, 'people', { id: x.person_id }))?.name).split(/\s+/)[0])) }
  }
  return { met: await met(s, p), coffee }
}

export async function eveningGuest(s: Store, p: Row, a: Row, env: Env) {
  switch (a.action) {
    case 'here': {
      const t = await theirs(s, p, env)
      if (!t) throw new Oops("There's no evening of yours today.")
      await arrive(s, t.ed, t.b, env); return true
    }
    case 'pass_mission': { // they'd rather not; someone else gets it
      const t = await theirs(s, p, env)
      if (!t || t.b.mission == null) return true
      const no = t.b.mission, free = (await s.all('bookings', { edition_id: t.ed.id, status: 'reserved' })).filter(x => x.arrived_at && x.mission == null && x.id !== t.b.id)
      await s.set('bookings', { id: t.b.id }, { mission: null })
      if (free.length) await s.set('bookings', { id: free[Math.floor(Math.random() * free.length)].id }, { mission: no })
      return true
    }
    case 'later_topic': {
      const t = await theirs(s, p, env)
      if (t && (t.ed.table_topics || []).includes(a.topic)) await s.set('bookings', { id: t.b.id }, { later_topic: a.topic })
      return true
    }
    case 'more_time': {
      const t = await theirs(s, p, env)
      if (!t?.b.arrived_at || t.ed.stage !== 'closing') throw new Oops("The closing question isn't open.")
      const here = new Set((await s.all('bookings', { edition_id: t.ed.id, status: 'reserved' })).filter(x => x.arrived_at).map(x => x.person_id))
      const chosen = [...new Set((Array.isArray(a.people) ? a.people : []) as string[])].filter(id => id !== p.id && here.has(id)).slice(0, 3)
      await s.drop('wishes', { edition_id: t.ed.id, person_id: p.id })
      for (const id of chosen.length ? chosen : [null]) await s.add('wishes', { organiser_id: p.organiser_id, edition_id: t.ed.id, person_id: p.id, other_id: id })
      return true
    }
    case 'came_of_it': {
      if (!(await met(s, p)).some(m => m!.id === a.other_id)) throw new Oops("You can only do this for people you've sat with.")
      await s.drop('bonds', { person_id: p.id, other_id: a.other_id })
      if (WHAT.includes(a.what)) await s.add('bonds', { organiser_id: p.organiser_id, person_id: p.id, other_id: a.other_id, what: a.what })
      return true
    }
  }
  return false
}
