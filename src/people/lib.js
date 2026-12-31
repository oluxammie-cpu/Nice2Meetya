import { PRACTICE } from '../lib/backend.js'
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
export function groups(list) {
  const last = lastEdition(list)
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
  return g.map(([key, label, test]) => ({ key, label, people: list.filter(test) }))
}
