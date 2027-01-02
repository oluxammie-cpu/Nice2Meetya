// The crew's rules: who they are, and the little their own page shows them. Never a guest's name, number or payment.
import { Oops, text, one, type Row, type Store, type Env } from './core.ts'
import { addDays, nameOf } from './terms.ts'
import { PARTS } from './parts.ts'
import { JOBS, MOST, tasksFor } from './jobs.ts'

const logOf = async (s: Store, c: Row, edition_id: string) => (await one(s, 'crew_log', { edition_id, crew_id: c.id })) || (await s.add('crew_log', { organiser_id: c.organiser_id, edition_id, crew_id: c.id }))
const ticked = (done: unknown, key: string, on: boolean) => { const x = (Array.isArray(done) ? done : []).filter(k => k !== key); return on ? [...x, key] : x }
const known = (job: string, key: string) => ['', ...Object.keys(PARTS), 'done'].some(st => tasksFor(job, st).some(t => t.key === key))

export async function crewHost(s: Store, org: string, b: Row, env: Env) {
  const own = { organiser_id: org }
  const theirs = async () => { const c = await one(s, 'crew', { id: b.crew_id, ...own }), ed = await one(s, 'editions', { id: b.edition_id, ...own }); if (!c || !ed) throw new Oops('They are no longer on your crew.'); return { c, ed } }
  switch (b.action) {
    case 'crew_save': {
      const name = text(b.name, 120), phone = env.phone(b.phone), all = await s.all('crew', own)
      if (!name) throw new Oops('Add their name.')
      if (!phone) throw new Oops("That phone number doesn't look right.")
      if (!(b.job in JOBS)) throw new Oops('Choose what they will do.')
      if (all.some(c => c.phone === phone && c.id !== b.id)) throw new Oops('That number is already on your crew.')
      if (b.id) { await s.set('crew', { id: b.id, ...own }, { name, phone, job: b.job }); return true }
      if (all.length >= MOST) throw new Oops(`You already have ${MOST}. Remove someone first.`)
      await s.add('crew', { ...own, name, phone, job: b.job }); return true
    }
    case 'crew_drop': await s.drop('crew', { id: b.id, ...own }); return true
    case 'crew_here': { const { c, ed } = await theirs(), l = await logOf(s, c, ed.id); await s.set('crew_log', { id: l.id }, { here_at: b.here ? env.now : null }); return true }
    case 'crew_tick': {
      const key = text(b.key, 60)
      if (!b.crew_id) { // the host's own list
        const ed = await one(s, 'editions', { id: b.edition_id, ...own })
        if (ed && known('host', key)) await s.set('editions', { id: ed.id }, { host_done: ticked(ed.host_done, key, !!b.done) })
        return true
      }
      const { c, ed } = await theirs(), l = await logOf(s, c, ed.id)
      if (known(c.job, key)) await s.set('crew_log', { id: l.id }, { done: ticked(l.done, key, !!b.done) })
      return true
    }
  }
  return false
}

const clock = (t: number) => new Date(t).toLocaleTimeString('en-GB', { hour: 'numeric', minute: '2-digit', hour12: true, timeZone: 'Africa/Lagos' })

/** One of the crew, by their private link. */
export async function crewAction(s: Store, b: Row, env: Env) {
  const c = String(b.token || '').length > 10 ? await one(s, 'crew', { token: text(b.token, 80) }) : null
  if (!c) throw new Oops("This link isn't one of ours. Check that you copied all of it.")
  const eds = (await s.all('editions', { organiser_id: c.organiser_id, status: 'open' })).sort((a, z) => a.date.localeCompare(z.date))
  const ed = eds.find(e => e.date === env.today) || eds.find(e => e.stage && e.date === addDays(env.today, -1)) // past midnight it is still the same evening
  const who = { name: text(c.name).split(/\s+/)[0], job: JOBS[c.job] }
  if (!ed) { const n = eds.find(e => e.date > env.today); return { ...who, next: n ? { name: n.theme, date: n.date, venue: n.venue } : null } }

  let log = await one(s, 'crew_log', { edition_id: ed.id, crew_id: c.id })
  if (b.action === 'here' && !log?.here_at) { log ||= await logOf(s, c, ed.id); [log] = await s.set('crew_log', { id: log.id }, { here_at: env.now }) }
  else if (b.action === 'tick' && known(c.job, text(b.key, 60))) { log ||= await logOf(s, c, ed.id); [log] = await s.set('crew_log', { id: log.id }, { done: ticked(log.done, text(b.key, 60), !!b.done) }) }

  const k = ed.kit || {}, run: string[] = ed.run || [], usable = (x: string) => (x === 'pairs' ? !!k.pairs?.length : x === 'moments' ? !!k.moments?.length : x === 'word' ? !!k.word : true)
  const ahead = ed.stage === 'done' ? [] : run.slice(run.indexOf(ed.stage) + 1).filter(usable), then = ed.stage === 'done' ? '' : ahead[0] || 'done'
  const title = (x: string) => (x === 'done' ? 'After everyone leaves' : x ? PARTS[x][0] : 'Before the doors open')
  // When to have dinner ready, once the evening is past arrivals
  const now = Date.parse(env.now), mins = PARTS[ed.stage]?.[1] || 0, before = ahead.indexOf('dinner')
  const dinner = c.job.includes('arrivals') && ['tables', 'topics', 'word', 'pairs', 'moments'].includes(ed.stage) && before >= 0
    ? clock(Math.max(now, Date.parse(ed.stage_at) + mins * 60000) + ahead.slice(0, before).reduce((t, x) => t + PARTS[x][1], 0) * 60000) : ''
  const booked = ed.stage === 'doors' ? await s.all('bookings', { edition_id: ed.id, status: 'reserved' }) : null
  return {
    ...who, here: !!log?.here_at, evening: nameOf(ed as any), venue: ed.venue, title: title(ed.stage), dinner, notice: ed.stage === 'done' ? '' : ed.notice || '',
    tasks: tasksFor(c.job, ed.stage).map(t => ({ ...t, done: (log?.done || []).includes(t.key) })),
    then: then ? { title: title(then), tasks: tasksFor(c.job, then).map(t => t.text) } : null,
    room: booked ? { in: booked.filter(x => x.arrived_at).length, of: booked.length } : null, over: ed.stage === 'done',
  }
}
