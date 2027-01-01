// Works out the host's calendar from what is already on the site, so nothing is typed twice.
import { addDays, deadlines, halfOf, naira, nameOf } from './terms.ts'
type Row = Record<string, any>
const POST: Row = { question: 'a question', member: 'meet a member', help: 'who can help?', together: 'something to do together', news: 'a word from us' }

export function calendar(d: Row) {
  const out: Row[] = [], eds = d.editions.filter((e: Row) => e.status !== 'closed')
  eds.forEach((e: Row, i: number) => {
    const n = nameOf(e as any), dl = deadlines(e.date, e as any), last = i ? addDays(eds[i - 1].date, 4) : ''
    const add = (k: string, date: string | null, title: string, tab = 'bookings', kind = 'task') => date && out.push({ key: `${k}:${e.id}`, date, title, kind, go: ['editions', e.id, tab], until: date < e.date ? e.date : '' })
    const topics = addDays(e.date, -80) > last ? addDays(e.date, -80) : last
    const after = (n: number, from: string) => (addDays(e.date, n) > from ? addDays(e.date, n) : addDays(from, 7))
    const poll = after(-66, topics), theme = after(-52, poll), by = `the ${n} evening`
    if (!e.theme) out.push( // once there's a theme, there's nothing left to vote on
      { key: `topics:${e.id}`, date: topics, title: `Put the themes for ${by} to a vote`, kind: 'task', go: ['themes'], until: e.date },
      { key: `poll:${e.id}`, date: poll, title: `Count the votes and choose the theme for ${by}`, kind: 'task', go: ['themes'], until: e.date })
    add('theme', theme, `Announce the theme and date for ${by}`, 'details')
    if (!e.venue) add('venue', addDays(e.opens_members || addDays(e.date, -34), -14), `Settle the venue: ${n}`, 'details')
    add('members', e.opens_members, `Send members their invitations: ${n}`, 'invitations')
    add('waitlist', e.opens_waitlist, `Invite the waitlist: ${n}`, 'invitations')
    add('nudge', addDays(dl.half, -3), `Remind those yet to pay ${naira(halfOf(e.price_kobo))}: ${n}`)
    add('half', dl.half, `${naira(halfOf(e.price_kobo))} is due: ${n}`, 'bookings', 'date')
    add('nudge2', addDays(dl.move, -3), `Remind those still owing about the last day to move: ${n}`)
    add('move', dl.move, `Last day to move money: ${n}`, 'bookings', 'date')
    add('full', dl.full, `Everything is due: ${n}`, 'bookings', 'date')
    add('orders', addDays(dl.full, 1), e.serving === 'choose' && e.mains?.length ? `Send the dinner orders to the kitchen: ${n}` : `Tell the venue how many are coming: ${n}`)
    if ((e.run || []).includes('topics') && (e.table_topics || []).length < 2) add('second', addDays(e.date, -3), `Choose the topics for the second tables: ${n}`, 'evening')
    add('evening', e.date, e.theme || 'The evening', 'evening', 'evening')
    add('thanks', addDays(e.date, 1), `Thank everyone who came: ${n}`, 'after')
    add('coffee', addDays(e.date, 5), `Set up the coffee groups: ${n}`, 'after')
  })
  for (const p of d.posts) out.push({ key: `post:${p.id}`, date: p.date, title: `After-room: ${POST[p.kind]}`, kind: 'task', go: ['afterroom'], done: !!p.posted_at, own: true })
  for (const c of d.coffees) if (c.date) out.push({ key: `cup:${c.id}`, date: c.date, title: `Coffee at ${c.place || 'a place to be chosen'}`, kind: 'date', go: ['editions', c.edition_id, 'after'] })
  for (const x of out) if (x.key.startsWith('coffee:')) { const mine = d.coffees.filter((c: Row) => 'coffee:' + c.edition_id === x.key); if (mine.length && mine.every((c: Row) => c.date)) x.done = true }
  const changed = new Map(d.plans.filter((p: Row) => p.key).map((p: Row) => [p.key, p])) as Map<string, Row>
  const all = out.map(x => { const c = changed.get(x.key); return c ? { ...x, date: c.date || x.date, done: c.done || x.done } : x })
  for (const p of d.plans) if (!p.key) all.push({ id: p.id, key: p.id, date: p.date, title: p.title, kind: 'own', done: p.done })
  return all.sort((a, b) => a.date.localeCompare(b.date) || (b.kind === 'evening' ? 1 : 0) - (a.kind === 'evening' ? 1 : 0))
}
