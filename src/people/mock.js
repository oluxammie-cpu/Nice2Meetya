// Practice data. Everyone here is made up, and nothing is saved or sent.
const wait = (v, ms = 200) => new Promise(r => setTimeout(() => r(structuredClone(v)), ms))
const reunion = [{ label: 'The Reunion', date: '2026-12-29' }], june = [{ label: 'Edition VIII', date: '2026-06-27' }]
const P = (id, name, status, work, area, extra = {}) => ({ id, name, phone: '23480100000' + id, email: '', status, work, help: '', meet: '', area, came_through: '', note: '', attended: [], no_invites: false, ...extra })
let list = [
  P('01', 'Bayo Martins', 'attended', 'Runs a logistics company', 'Mainland', { help: 'Raising money, hiring drivers', meet: 'Someone in fintech', email: 'bayo@example.com', attended: [...reunion, ...june] }),
  P('02', 'Kemi Lawal', 'attended', 'Architect', 'Island', { help: 'Building plans and approvals', meet: 'People who run restaurants', came_through: 'Bayo Martins', email: 'kemi@example.com', attended: reunion }),
  P('03', 'Zainab Musa', 'attended', 'Paediatrician', 'Island', { help: 'Child health', attended: june }),
  P('04', 'Dapo Shonibare', 'attended', 'Film producer', 'Island', { attended: june, email: 'dapo@example.com' }),
  P('05', 'Tolu Bankole', 'invited', 'Finance manager', 'Mainland', { came_through: 'Bayo Martins' }),
  P('06', 'Ifeoma Obi', 'waitlist', 'Lawyer', 'Mainland', { note: 'Call on Saturday' }),
  P('07', 'Chidi Eze', 'waitlist', 'Product designer', ''),
  P('08', 'Hassan Bello', 'waitlist', '', ''),
]
let messages = [
  { id: 'm1', title: 'Are you still interested?', body: "Hi {first name}, it's Sam from Nice2Meetya! You asked about joining us a while back and I haven't forgotten. Our next evening is on Easter Sunday, 28 March; are you still interested? If you are, let me know a good time and I'll give you a quick call.", updated_at: '2026-12-31T10:00:00Z' },
  { id: 'm2', title: 'The 2027 dates', body: 'Hi {first name}, happy new year!\n\nNice2Meetya! holds on 28 March, 12 June, 1 October and 28 December this year. Please put them in your calendar now; seats for March open on 22 February and you\'ll hear before anyone else.\n\nSam', updated_at: '2026-12-31T09:00:00Z' },
]
let sends = [], n = 100
const overview = (extra = {}) => wait({ me: { name: 'Sam' }, people: [...list].sort((a, b) => a.name.localeCompare(b.name)), messages, sends, ...extra })
const norm = v => { const d = String(v || '').replace(/\D/g, ''); return d.startsWith('0') && d.length === 11 ? '234' + d.slice(1) : d.length >= 10 ? d : null }

export async function people(action, b) {
  if (action === 'add_people') {
    let added = 0, already = 0, skipped = 0
    for (const r of b.rows) {
      const phone = norm(r.phone), name = String(r.name || '').trim()
      if (!name || !phone) skipped++
      else if (list.some(p => p.phone === phone)) already++
      else { list.push({ ...P(String(n++), name, b.status, '', ''), phone }); added++ }
    }
    return overview({ result: { added, already, skipped } })
  }
  if (action === 'save_person') {
    const phone = norm(b.person.phone)
    if (!b.person.name.trim()) throw new Error('Add their name.')
    if (!phone) throw new Error("That phone number doesn't look right.")
    if (list.some(p => p.phone === phone && p.id !== b.person.id)) throw new Error('Someone else on your list has that number.')
    list = list.map(p => (p.id === b.person.id ? { ...p, ...b.person, phone } : p))
  }
  if (action === 'remove_person') list = list.filter(p => p.id !== b.id)
  if (action === 'save_message') {
    if (!b.title.trim() || !b.body.trim()) throw new Error('A saved message needs a name and some words.')
    const row = { id: b.id || 'm' + n++, title: b.title, body: b.body, updated_at: new Date().toISOString() }
    messages = [row, ...messages.filter(m => m.id !== row.id)]
  }
  if (action === 'remove_message') messages = messages.filter(m => m.id !== b.id)
  const log = (person_id, title, body, channel) => { sends = [{ id: 's' + n++, person_id, title, body, channel, sent_at: new Date().toISOString() }, ...sends] }
  if (action === 'log_whatsapp') log(b.person_id, b.title, b.body, 'whatsapp')
  if (action === 'send_email') {
    b.person_ids.forEach(id => log(id, b.subject, b.body, 'email'))
    return wait({ sent: b.person_ids, failed: [] }, 500)
  }
  return overview()
}
