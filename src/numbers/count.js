// The counting, kept apart from the page so it can be tested
const key = e => `${e.label}|${e.date}`, day = d => String(d).slice(0, 10)
export const evenings = (people, history = []) => [...new Map([...history, ...people.flatMap(p => p.attended || [])].map(e => [key(e), { label: e.label, date: day(e.date) }])).values()].sort((a, b) => a.date.localeCompare(b.date))
export const cameTo = (p, e) => (p.attended || []).some(a => key({ ...a, date: day(a.date) }) === key(e))
export const firstOf = p => (p.attended || []).map(a => day(a.date)).sort()[0] || ''
export const lastOf = p => (p.attended || []).map(a => day(a.date)).sort().at(-1) || ''
export const toFill = people => people.filter(p => p.status === 'attended' && !p.history_at).sort((a, b) => a.name.localeCompare(b.name))

/** Who brought someone: what a host recorded, or else the first person who sent them an invitation. */
export function bringer(p, passes = []) {
  if (p.came_how) return p.came_how === 'person' ? p.brought_by : null
  return passes.filter(x => x.person_id === p.id && x.invited_by).sort((a, b) => String(a.sent_at || a.created_at || '').localeCompare(String(b.sent_at || b.created_at || '')))[0]?.invited_by || null
}

/** People who came because of someone. Invitations alone don't count, and coming back counts for more. */
export function ambassadors(people, passes, hostIds = []) {
  const out = {}
  for (const p of people) {
    const by = p.status === 'attended' && bringer(p, passes), who = by && people.find(x => x.id === by)
    if (who && !hostIds.includes(by)) (out[by] ||= { person: who, brought: [] }).brought.push(p)
  }
  return Object.values(out).map(a => ({ ...a, back: a.brought.filter(p => (p.attended || []).length > 1).length }))
    .sort((a, b) => b.brought.length + 2 * b.back - a.brought.length - 2 * a.back || a.person.name.localeCompare(b.person.name))
}

/** Of everyone whose first evening wasn't the latest one, how many have come again. */
export function returning(people, all) {
  const latest = all.at(-1)?.date, had = people.filter(p => firstOf(p) && firstOf(p) !== latest)
  return { of: had.length, back: had.filter(p => (p.attended || []).length > 1).length }
}

export function eachEvening(people, all, { editions = [], passes = [], bookings = [] } = {}) {
  return all.map(e => {
    const came = people.filter(p => cameTo(p, e)), ed = editions.find(x => x.date === e.date && x.stage === 'done'), bks = ed ? bookings.filter(b => b.edition_id === ed.id) : []
    return { ...e, came: came.length, fresh: came.filter(p => firstOf(p) === e.date).length, ed,
      site: ed && { invited: passes.filter(x => x.edition_id === ed.id && x.sent_at).length, reserved: bks.filter(b => b.status === 'reserved').length, money: bks.filter(b => b.status !== 'moved').reduce((t, b) => t + (b.paid || 0), 0), food: ed.food_kobo } }
  }).reverse()
}

/** Members last seen more than a year ago, the most faithful first. Those who have moved abroad aren't missing. */
export const drifting = (people, today) => {
  const line = `${Number(today.slice(0, 4)) - 1}${today.slice(4)}`
  return people.filter(p => p.status === 'attended' && !p.no_invites && p.area !== 'Abroad' && lastOf(p) && lastOf(p) < line).sort((a, b) => b.attended.length - a.attended.length || lastOf(b).localeCompare(lastOf(a)))
}
