import { PRACTICE } from '../lib/backend.js'
import { addDays, lagosToday } from '../../supabase/functions/_shared/terms.ts'
export const first = n => String(n || '').trim().split(/\s+/)[0]
export const prettyPhone = p => (p?.startsWith('234') ? '0' + p.slice(3) : p || '')
export const STATUS = { waitlist: 'Waitlist', invited: 'Invited', attended: 'Attended' }
export const AREAS = ['Mainland', 'Island', 'Outside Lagos']
export const NAME = '{first name}'
export const LINK = '{their link}'
export const pageLink = token => `${PRACTICE ? 'https://maisondeslesnobles.com' : window.location.origin}/me/${token}`
export const fill = (body, person) => body.split(NAME).join(first(person.name)).split(LINK).join(pageLink(person.token))
export const shortDate = iso => new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'Africa/Lagos' })

// The most recent edition anyone on the list came to
export function lastEdition(list) {
  return list.flatMap(p => p.attended || []).sort((a, b) => String(b.date).localeCompare(String(a.date)))[0] || null
}
const cameTo = (p, ed) => !!ed && (p.attended || []).some(a => a.label === ed.label && a.date === ed.date)

// The groups you can look at or write to. The same groups in both places, so the numbers always agree.
export const times = p => (p.attended || []).length
export const lastSeen = p => (p.attended || []).map(a => String(a.date)).sort().at(-1) || ''
const monthYear = d => new Date(d + 'T00:00:00Z').toLocaleDateString('en-GB', { month: 'short', year: 'numeric', timeZone: 'UTC' })
export const record = p => (p.status !== 'attended' ? STATUS[p.status] : times(p) ? `${times(p)} ${times(p) === 1 ? 'evening' : 'evenings'}, ${monthYear(lastSeen(p))}` : 'Attended')

export function groups(list) {
  const last = lastEdition(list), yearAgo = addDays(lagosToday(), -365), came = p => p.status === 'attended'
  const g = [
    ['all', 'Everyone', () => true],
    ['asked', 'Waiting to hear from you', p => !!p.asked_at],
    ['waitlist', 'Waitlist', p => p.status === 'waitlist'],
    ['invited', 'Invited', p => p.status === 'invited'],
    ['attended', 'Attended', p => p.status === 'attended'],
  ]
  if (last) g.push(
    ['came', `Came to ${last.label}`, p => cameTo(p, last)],
    ['missed', `Attended before, missed ${last.label}`, p => p.status === 'attended' && !cameTo(p, last)],
  )
  const more = [
    ['regulars', 'Regulars, 3 evenings or more', p => came(p) && times(p) >= 3],
    ['twice', 'Came twice', p => came(p) && times(p) === 2],
    ['once', 'Came once', p => came(p) && times(p) === 1],
    ['quiet', 'Not seen for a year or more', p => came(p) && times(p) > 0 && lastSeen(p) < yearAgo],
    ['unknown', 'No evening on record yet', p => came(p) && !times(p)],
    ['stories', 'Work to summarise', p => !!p.story && p.work === p.story && p.story.length > 40],
  ].filter(x => list.some(x[2])) // these show only when there is someone in them
  return [...g, ...more].map(([key, label, test]) => ({ key, label, people: list.filter(test) }))
}
