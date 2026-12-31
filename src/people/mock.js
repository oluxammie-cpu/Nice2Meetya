import { T, ORG, store, phone as norm, getToday } from '../practice/db.js'
const wait = (v, ms = 150) => new Promise(r => setTimeout(() => r(structuredClone(v)), ms))
const overview = (extra = {}) => wait({ me: { name: 'Sam' }, people: [...T.people].sort((a, b) => a.name.localeCompare(b.name)), messages: T.messages, sends: T.sends, ...extra })
let n = 500

export async function people(action, b) {
  if (action === 'add_people') {
    let added = 0, already = 0, skipped = 0
    for (const r of b.rows) {
      const phone = norm(r.phone), name = String(r.name || '').trim()
      if (!name || !phone) skipped++
      else if (T.people.some(p => p.phone === phone)) already++
      else { await store.add('people', { organiser_id: ORG, name, phone, status: b.status }); added++ }
    }
    return overview({ result: { added, already, skipped } })
  }
  if (action === 'save_person') {
    const phone = norm(b.person.phone)
    if (!b.person.name.trim()) throw new Error('Add their name.')
    if (!phone) throw new Error("That phone number doesn't look right.")
    if (T.people.some(p => p.phone === phone && p.id !== b.person.id)) throw new Error('Someone else on your list has that number.')
    await store.set('people', { id: b.person.id }, { ...b.person, phone })
  }
  if (action === 'mark_came') {
    const same = a => a.label === b.label && a.date === b.date
    for (const p of T.people) { const rest = (p.attended || []).filter(a => !same(a)); if (b.ids.includes(p.id)) { p.status = 'attended'; p.attended = [...rest, { label: b.label, date: b.date }] } else p.attended = rest }
  }
  if (action === 'remove_person') {
    if (T.bookings.some(x => x.person_id === b.id)) throw new Error("They have a booking or a payment on record, so they can't be removed.")
    T.people = T.people.filter(p => p.id !== b.id); T.passes = T.passes.filter(p => p.person_id !== b.id)
  }
  if (action === 'save_message') {
    if (!b.title.trim() || !b.body.trim()) throw new Error('A saved message needs a name and some words.')
    const row = { id: b.id || 'm' + n++, title: b.title, body: b.body, updated_at: new Date().toISOString() }
    T.messages = [row, ...T.messages.filter(m => m.id !== row.id)]
  }
  if (action === 'remove_message') T.messages = T.messages.filter(m => m.id !== b.id)
  const log = (person_id, title, body, channel) => { T.sends = [{ id: 's' + n++, person_id, title, body, channel, sent_at: getToday() + 'T10:00:00Z' }, ...T.sends] }
  if (action === 'log_whatsapp') { log(b.person_id, b.title, b.body, 'whatsapp'); await store.set('people', { id: b.person_id }, { asked_at: null }) }
  if (action === 'send_email') { b.person_ids.forEach(id => log(id, b.subject, b.body, 'email')); return wait({ sent: b.person_ids, failed: [] }, 400) }
  return overview()
}
