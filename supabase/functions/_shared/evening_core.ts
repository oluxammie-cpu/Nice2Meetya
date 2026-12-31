// The evening: arriving, the two small tables, the closing question, and who met whom.
import { Oops, text, one, type Row, type Store, type Env } from './core.ts'
import { nameOf, longDate, addDays } from './terms.ts'
import { PARTS, STYLES } from './parts.ts'

/* ─────────── What goes with the theme ─────────── */
const list = (v: unknown) => (Array.isArray(v) ? v : [])
const num = (v: unknown) => { const n = Number(String(v ?? '').replace(/[^0-9.]/g, '')); return Number.isFinite(n) && n > 0 && n < 1e12 ? n : 0 }

/** Arrivals always open the evening and the closing question always ends it; the rest is the host's choice. */
export const cleanRun = (v: unknown) => ['doors', ...new Set(list(v).filter((k: string) => k in PARTS && k !== 'doors' && k !== 'closing')), 'closing'] as string[]

export function cleanLinks(l: Row) {
  const out: Row = {}
  for (const [k, name] of [['playlist', 'playlist'], ['afterroom', 'after-room']]) {
    let v = text(l?.[k], 500)
    if (!v) continue
    if (/^[a-z0-9-]+(\.[a-z0-9-]+)+(\/|$)/i.test(v)) v = 'https://' + v
    if (!/^https:\/\/[^\s"'<>]+$/i.test(v)) throw new Oops(`The ${name} link doesn't look right. Copy it again, all of it.`)
    out[k] = v
  }
  return out
}
export function cleanKit(k: Row) {
  return {
    first: text(k.first), second: text(k.second), word: text(k.word, 120), story: text(k.story), toast: text(k.toast, 160), promise: text(k.promise, 120),
    notes: Object.fromEntries(Object.keys(PARTS).map(p => [p, text(k.notes?.[p], 1500)]).filter(x => x[1])),
    pairs: list(k.pairs).map((p: unknown) => list(p).map(x => text(x, 60))).filter((p: string[]) => p.length === 2 && p[0] && p[1]).slice(0, 12),
    spies: list(k.spies).map((m: Row) => ({ title: text(m?.title, 60), brief: text(m?.brief, 500) })).filter((m: Row) => m.title && m.brief).slice(0, 6),
    moments: list(k.moments).map((m: Row) => ({
      kind: ['side', 'guess'].includes(m?.kind) ? m.kind : 'talk', h: text(m?.h, 160), q: text(m?.q), note: text(m?.note, 600),
      ...(m?.kind === 'side' ? { a: text(m.a, 40), b: text(m.b, 40) } : {}), ...(m?.kind === 'guess' ? { ask: text(m.ask, 200), answer: num(m.answer), show: text(m.show, 60) } : {}),
    })).filter((m: Row) => m.h && (m.kind !== 'side' || (m.a && m.b)) && (m.kind !== 'guess' || (m.ask && m.answer))).slice(0, 30),
  }
}

/* ─────────── What the room is being asked right now ─────────── */
export function askedNow(ed: Row): Row | null {
  const k = ed.kit || {}, i = ed.item_no || 0
  if (ed.asking) return { key: 'ask-' + ed.asking.n, kind: ed.asking.options?.length ? 'choice' : 'word', q: ed.asking.q, options: ed.asking.options || [] }
  if (ed.stage === 'doors' && (ed.run || []).includes('stories')) return { key: 'story', kind: 'story', q: k.story, options: [] }
  if (ed.stage === 'word') return { key: 'word', kind: 'word', q: k.word, options: [] }
  if (ed.stage === 'pairs' && k.pairs?.[i]) return { key: 'pair-' + i, kind: 'choice', q: 'This or That?', options: k.pairs[i], no: i + 1, of: k.pairs.length }
  const m = ed.stage === 'moments' && k.moments?.[i]
  if (m) return { key: 'moment-' + i, kind: m.kind === 'side' ? 'choice' : m.kind === 'guess' && !ed.reveal ? 'guess' : 'talk', head: m.h, q: m.kind === 'guess' && !ed.reveal ? m.ask : m.q, options: m.kind === 'side' ? [m.a, m.b] : [], shown: m.kind === 'guess' && ed.reveal ? m.show : '', no: i + 1, of: k.moments.length }
  return null
}

const cap = (w: string) => (w ? w[0].toUpperCase() + w.slice(1) : w)
/** Totals only: never who said what. The one exception is the closest guess, whose name is called out. */
async function tally(s: Store, ed: Row, now: Row | null) {
  const all = await s.all('answers', { edition_id: ed.id }), mine = now ? all.filter(x => x.key === now.key) : []
  const out: Row = { count: mine.length }
  if (now?.kind === 'choice') out.split = now.options.map((_: string, i: number) => mine.filter(x => x.value === String(i)).length)
  if (now?.kind === 'word') { const c: Row = {}; for (const x of mine) c[x.value] = (c[x.value] || 0) + 1; out.words = Object.entries(c).sort((a: any, b: any) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, 30).map(([w, n]) => [cap(w), n]) }
  if (now?.shown && mine.length) {
    const answer = ed.kit.moments[ed.item_no].answer, gap = (x: Row) => Math.abs(Number(x.value) - answer), best = Math.min(...mine.map(gap))
    out.closest = await Promise.all(mine.filter(x => gap(x) === best).slice(0, 3).map(async x => text((await one(s, 'people', { id: x.person_id }))?.name).split(/\s+/)[0]))
  }
  if ((ed.run || []).includes('stories')) out.stories = all.filter(x => x.key === 'story').sort((a, b) => a.id.localeCompare(b.id)).map(x => x.value)
  return out
}
export const liveTally = (s: Store, ed: Row) => tally(s, ed, askedNow(ed))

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
  const to = (ed: Row, stage: string) => s.set('editions', { id: ed.id }, { stage, stage_at: env.now, notice: '', item_no: 0, reveal: false, asking: null, timer_ends_at: null })
  switch (b.action) {
    case 'table_topics': { const ed = await mine(); await s.set('editions', { id: ed.id }, { table_topics: [...new Set((Array.isArray(b.topics) ? b.topics : []).map((t: unknown) => text(t, 80)).filter(Boolean))].slice(0, 6) }); return true }
    case 'arrived': {
      const ed = await mine(), bk = await one(s, 'bookings', { id: b.booking_id, edition_id: ed.id, status: 'reserved' })
      if (!bk) throw new Oops('That seat is no longer reserved.')
      if (b.here) await arrive(s, ed, bk, env)
      else { await s.set('bookings', { id: bk.id }, { arrived_at: null, mission: null }); await s.drop('seats', { edition_id: ed.id, person_id: bk.person_id }) }
      return true
    }
    case 'sat_at': { // someone sat elsewhere, or had left; what really happened is what people see afterwards
      const ed = await mine(), round = b.round === 2 ? 2 : 1, no = Math.round(Number(b.table_no)), w = { edition_id: ed.id, round, person_id: b.person_id }
      const bk = await one(s, 'bookings', { edition_id: ed.id, person_id: b.person_id, status: 'reserved' }), nos = new Set((await s.all('seats', { edition_id: ed.id, round })).map(x => x.table_no))
      if (!bk?.arrived_at) throw new Oops("They haven't come in.")
      if (no && !nos.has(no)) throw new Oops("There's no such table.")
      await s.drop('seats', w)
      if (no) await s.add('seats', { ...w, organiser_id: org, table_no: no })
      return true
    }
    case 'draw': { const ed = await mine(), round = b.round === 2 ? 2 : 1; await draw(s, ed, round); await to(ed, round === 2 ? 'topics' : 'tables'); return true }
    case 'stage': { const ed = await mine(); 
      if (!(b.stage in PARTS)) throw new Oops('Unknown action')
      if (ROUND[b.stage] && !(await s.all('seats', { edition_id: ed.id, round: ROUND[b.stage] })).length) throw new Oops("Those tables haven't been drawn yet.")
      if (['pairs', 'moments'].includes(b.stage) && !ed.kit?.[b.stage]?.length) throw new Oops(b.stage === 'pairs' ? 'Add some This or That pairs first.' : 'Add some moments first.')
      await to(ed, b.stage); return true
    }
    case 'kit': { const ed = await mine(); await s.set('editions', { id: ed.id }, { kit: cleanKit(b.kit || {}) }); return true }
    case 'links': { const ed = await mine(); await s.set('editions', { id: ed.id }, { links: cleanLinks(b.links || {}) }); return true }
    case 'run': { // a Reunion lets each regular bring two; every other evening, one
      const ed = await mine(), run = cleanRun(b.run), is = (r: string[]) => r.join() === STYLES.reunion.run.join(), change = is(run) !== is(ed.run || [])
      await s.set('editions', { id: ed.id }, { run, ...(change && is(run) && ed.guests_each === 1 ? { guests_each: 2 } : change && !is(run) && ed.guests_each === 2 ? { guests_each: 1 } : {}) }); return true
    }
    case 'ask_room': { // any question, any time: one word back, or a choice
      const ed = await mine(), q = text(b.q, 200), options = [...new Set(list(b.options).map((o: unknown) => text(o, 60)).filter(Boolean))].slice(0, 6)
      if (!q) { await s.set('editions', { id: ed.id }, { asking: null }); return true }
      if (options.length === 1) throw new Oops('Give them at least two choices, or none for one word.')
      const used = (await s.all('answers', { edition_id: ed.id })).map(x => Number(x.key.match(/^ask-(\d+)$/)?.[1] || 0))
      await s.set('editions', { id: ed.id }, { asking: { n: Math.max(0, ed.asking?.n || 0, ...used) + 1, q, options } }); return true
    }
    case 'timer': { const ed = await mine(), m = Math.round(Number(b.minutes)); await s.set('editions', { id: ed.id }, { timer_ends_at: m > 0 && m <= 180 ? new Date(Date.parse(env.clock || env.now) + m * 60000).toISOString() : null }); return true }
    case 'item': {
      const ed = await mine(), n = Math.round(Number(b.no)), of = ed.stage === 'stories' ? (await s.all('answers', { edition_id: ed.id, key: 'story' })).length : ed.kit?.[ed.stage]?.length || 0
      if (n >= 0 && n < of) await s.set('editions', { id: ed.id }, { item_no: n, reveal: false }); return true
    }
    case 'reveal': { const ed = await mine(); await s.set('editions', { id: ed.id }, { reveal: true }); return true }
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
      await s.set('bookings', { edition_id: ed.id }, { diet: '' }) // no reason to keep it
      await to(ed, 'done'); return true
    }
  }
  return false
}

/* ─────────── The guest ─────────── */
async function theirs(s: Store, p: Row, env: Env) {
  const eds = (await s.all('editions', { organiser_id: p.organiser_id, status: 'open' })).filter(e => e.stage !== 'done' && (e.date === env.today || (e.stage && e.date >= addDays(env.today, -1)))) // one left open by mistake never blocks the next
    .sort((a, b) => (b.date === env.today ? 1 : 0) - (a.date === env.today ? 1 : 0))
  for (const ed of eds) { const b = await one(s, 'bookings', { edition_id: ed.id, person_id: p.id, status: 'reserved' }); if (b) return { ed, b } }
  return null
}

export async function tonightFor(s: Store, p: Row, env: Env) {
  const t = await theirs(s, p, env)
  if (!t) return null
  const { ed, b } = t, name = async (id: string) => (await one(s, 'people', { id }))?.name || ''
  const base = { stage: ed.stage || 'doors', here: !!b.arrived_at, name: nameOf(ed as any), venue: ed.venue, topics: (ed.run || []).includes('topics') && (ed.table_topics || []).length > 1 ? ed.table_topics : [], tables: (ed.run || []).includes('tables'), later: b.later_topic, notice: ed.notice || '', afterroom: ed.stage === 'closing' ? ed.links?.afterroom || null : null }
  if (!b.arrived_at) return base
  const round = ROUND[ed.stage], seats = round ? await s.all('seats', { edition_id: ed.id, round }) : [], mine = seats.find(x => x.person_id === p.id)
  const table = mine ? { no: mine.table_no, topic: round === 2 ? (ed.table_topics || [])[mine.table_no - 1] || '' : '', people: (await Promise.all(seats.filter(x => x.table_no === mine.table_no && x.person_id !== p.id).map(x => name(x.person_id)))).sort() } : null
  // At the first table, whoever invited someone introduces them
  const theirGuests = round === 1 && mine ? (await s.all('passes', { edition_id: ed.id, invited_by: p.id })).filter(x => seats.some(y => y.person_id === x.person_id && y.table_no === mine.table_no)) : []
  const introduce = await Promise.all(theirGuests.map(async x => text(await name(x.person_id)).split(/\s+/)[0]))
  const now = askedNow(ed), ask = now && { ...now, mine: (await one(s, 'answers', { edition_id: ed.id, person_id: p.id, key: now.key }))?.value ?? null }
  const reading = ed.stage === 'stories' ? (await tally(s, ed, null)).stories?.[ed.item_no] || '' : '', say = ed.stage === 'toast' ? ed.kit?.toast || '' : '', promise = ed.stage === 'promise' ? { edition_id: ed.id, lead: ed.kit?.promise || '' } : null, written = !!promise && !!(await one(s, 'promises', { edition_id: ed.id, person_id: p.id }))
  const spy = !['closing'].includes(ed.stage) && b.mission != null ? ed.kit?.spies?.[b.mission] || null : null
  const question = round === 1 ? ed.kit?.first || '' : round === 2 && !table?.topic ? ed.kit?.second || '' : ''
  if (ed.stage !== 'closing') return { ...base, table, introduce, spy, question, ask, reading, say, promise, written }
  const answered = (await s.all('wishes', { edition_id: ed.id, person_id: p.id })).length > 0
  const room = answered ? [] : await Promise.all((await s.all('bookings', { edition_id: ed.id, status: 'reserved' })).filter(x => x.arrived_at && x.person_id !== p.id).map(async x => ({ id: x.person_id, name: await name(x.person_id) })))
  return { ...base, ask: ed.asking ? ask : null, answered, room: room.sort((a, b) => a.name.localeCompare(b.name)) }
}

/** What the room's screen shows. Its key opens this and nothing else. */
export async function screenView(s: Store, k: unknown, env: Env) {
  const ed = text(k, 80).length >= 8 ? await one(s, 'editions', { screen_key: text(k, 80) }) : null
  if (!ed) throw new Oops("This screen link isn't one of ours.")
  const stage = ed.stage || 'doors', round = ROUND[stage], now = askedNow(ed), base = { stage, name: nameOf(ed as any), about: ed.about, notice: ed.notice || '', ends: ed.timer_ends_at }
  if (ed.asking || ['word', 'pairs', 'moments'].includes(stage)) { const { stories: _, ...t } = await tally(s, ed, now); return { ...base, ask: now, ...t } }
  if (stage === 'stories') { const all = (await tally(s, ed, null)).stories || []; return { ...base, reading: all[ed.item_no] || '', no: ed.item_no + 1, of: all.length } }
  if (stage === 'toast') return { ...base, say: ed.kit?.toast || '' }
  if (stage === 'promise') return { ...base, lead: ed.kit?.promise || '' }
  if (stage === 'doors' && now) return { ...base, sent: (await tally(s, ed, now)).count }
  if (round) {
    const seats = await s.all('seats', { edition_id: ed.id, round }), nos = [...new Set(seats.map(x => x.table_no))].sort((a, b) => a - b)
    const tables = await Promise.all(nos.map(async no => ({ no, topic: round === 2 ? (ed.table_topics || [])[no - 1] || '' : '', people: (await Promise.all(seats.filter(x => x.table_no === no).map(async x => (await one(s, 'people', { id: x.person_id }))?.name || ''))).sort() })))
    return { ...base, tables, question: round === 1 ? ed.kit?.first || '' : tables.some(t => t.topic) ? '' : ed.kit?.second || '' }
  }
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
  const kept = (await s.all('promises', { person_id: p.id })).sort((a, b) => String(b.written_at).localeCompare(String(a.written_at)))[0]
  const mine = (await s.all('bookings', { person_id: p.id })).filter(b => b.share).sort((a, b) => String(b.created_at || b.started_at).localeCompare(String(a.created_at || a.started_at)))
  return { met: await met(s, p), sharing: mine[0]?.share || '', picked: (await s.all('topics', { person_id: p.id })).map(x => x.words), coffee, promise: kept ? { id: kept.id, lead: kept.lead, cipher: kept.cipher, iv: kept.iv, progress: kept.progress, written: String(kept.written_at).slice(0, 10) } : null }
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
    case 'answer': {
      const t = await theirs(s, p, env), now = t?.b.arrived_at ? askedNow(t.ed) : null
      if (!t || !now || now.key !== a.key || now.kind === 'talk') throw new Oops('That question has closed.')
      let v = text(a.value, 240)
      if (now.kind === 'choice' && !(v in now.options)) throw new Oops('Pick one of the choices.')
      if (now.kind === 'word') v = v.split(/\s+/)[0].slice(0, 24).toLowerCase()
      if (now.kind === 'guess') v = String(num(v) || '')
      if (!v) throw new Oops(now.kind === 'guess' ? 'Type a number.' : 'Write something first.')
      const w = { edition_id: t.ed.id, person_id: p.id, key: now.key }
      if (!(await s.set('answers', w, { value: v })).length) await s.add('answers', { ...w, organiser_id: p.organiser_id, value: v })
      return true
    }
    case 'promise': { // arrives already scrambled by their phone
      const t = await theirs(s, p, env), ok = (v: unknown, max: number) => typeof v === 'string' && v.length <= max && /^[A-Za-z0-9_-]+$/.test(v)
      if (!t?.b.arrived_at || t.ed.stage !== 'promise') throw new Oops('This part of the evening has passed.')
      if (!ok(a.cipher, 8000) || !ok(a.iv, 64)) throw new Oops('Something went wrong locking it. Try again.')
      if (await one(s, 'promises', { edition_id: t.ed.id, person_id: p.id })) throw new Oops('Yours is already locked in.')
      await s.add('promises', { organiser_id: p.organiser_id, edition_id: t.ed.id, person_id: p.id, lead: t.ed.kit?.promise || '', cipher: a.cipher, iv: a.iv, written_at: env.now })
      return true
    }
    case 'progress': { const n = Math.round(Number(a.progress)); if (n >= 1 && n <= 5) await s.set('promises', { id: a.id, person_id: p.id }, { progress: n }); return true }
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
    case 'sharing': // theirs to change at any time, for every evening they've been to
      if (!['all', 'work', 'none'].includes(a.share)) throw new Oops('Choose what people can see.')
      await s.set('bookings', { person_id: p.id }, { share: a.share }); return true
    case 'came_of_it': {
      if (!(await met(s, p)).some(m => m!.id === a.other_id)) throw new Oops("You can only do this for people you've sat with.")
      await s.drop('bonds', { person_id: p.id, other_id: a.other_id })
      if (WHAT.includes(a.what)) await s.add('bonds', { organiser_id: p.organiser_id, person_id: p.id, other_id: a.other_id, what: a.what })
      return true
    }
  }
  return false
}
