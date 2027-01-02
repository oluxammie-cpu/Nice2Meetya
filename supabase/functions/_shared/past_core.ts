// People joining the list, and the evenings there have already been: what each was called, when it was and who came
import { Oops, text, one, isDate, type Row, type Store, type Env } from './core.ts'
import { AREAS } from './terms.ts'
const HOW = ['person', 'us', 'asked', 'unknown'], STATUS = ['waitlist', 'invited', 'attended']
const byDate = (a: Row, z: Row) => String(a.date).localeCompare(String(z.date))
const everyTen = async (rows: Row[], f: (r: Row) => Promise<unknown>) => { for (let i = 0; i < rows.length; i += 10) await Promise.all(rows.slice(i, i + 10).map(f)) }
const withEvening = (p: Row, e: Row) => [...(p.attended || []).filter((a: Row) => a.date !== e.date), { label: e.label, date: e.date }].sort(byDate)

/** Answers null when the action isn't one of these. */
export async function pastHost(s: Store, org: string, b: Row, env: Env): Promise<Row | null> {
  const own = { organiser_id: org }
  const history = async () => ((await one(s, 'organisers', { id: org }))?.history || []) as Row[]
  const keep = (list: Row[]) => s.set('organisers', { id: org }, { history: [...list].sort(byDate) })
  const onSite = async (date: string) => one(s, 'editions', { ...own, date })

  switch (b.action) {
    case 'add_people': {
      const evenings = (Array.isArray(b.evenings) ? b.evenings : []).map((e: Row) => ({ label: text(e?.label, 60), date: String(e?.date || '') })).filter((e: Row) => e.label && isDate(e.date) && e.date <= env.today).slice(0, 200)
      const status = evenings.length ? 'attended' : STATUS.includes(b.status) ? b.status : 'waitlist'
      const how = HOW.includes(b.how) ? b.how : '', by = how === 'person' ? await one(s, 'people', { id: b.brought_by, ...own }) : null
      if (how === 'person' && !by) throw new Oops('Choose who brought them.')
      const rows = (Array.isArray(b.rows) ? b.rows : []).slice(0, 2000).map((r: Row) => ({ name: text(r.name, 120), phone: env.phone(r.phone), email: text(r.email, 200).toLowerCase() }))
      if (rows.length === 1) {
        if (!rows[0].name) throw new Oops('Add their name.')
        if (!rows[0].phone) throw new Oops("That phone number doesn't look right. For a number outside Nigeria, start with + and the country code.")
        if (rows[0].email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(rows[0].email)) throw new Oops("That email doesn't look right.")
      }
      const good = [...new Map(rows.filter((r: Row) => r.name && r.phone).map((r: Row) => [r.phone, r])).values()] as Row[]
      const known = new Map((await s.all('people', own)).map(p => [p.phone, p])), ids: string[] = [], already: string[] = []
      await everyTen(good, async r => {
        const p = known.get(r.phone), from = how && p?.id !== by?.id ? { came_how: how, brought_by: by?.id || null, came_through: by?.name || '' } : {}
        const area = AREAS.includes(b.area) ? { area: b.area } : {}, filled = how && evenings.length ? { history_at: env.now } : {}
        if (!p) { ids.push((await s.add('people', { ...own, name: r.name, phone: r.phone, status, ...(r.email ? { email: r.email } : {}), ...(evenings.length ? { attended: [...evenings].sort(byDate) } : {}), ...from, ...area, ...filled })).id); return }
        // Someone already on the list keeps everything we know about them; only what was missing goes in
        already.push(p.name); ids.push(p.id)
        const patch = { ...(evenings.length ? { status: 'attended', attended: evenings.reduce((at: Row[], e: Row) => withEvening({ attended: at }, (p.attended || []).find((a: Row) => a.date === e.date) || e), p.attended || []) } : {}), ...(r.email && !p.email ? { email: r.email } : {}), ...(p.came_how || p.brought_by ? {} : from), ...(p.area ? {} : area) }
        if (Object.keys(patch).length) await s.set('people', { id: p.id, ...own }, patch)
      })
      return { added: ids.length - already.length, already: already.length, skipped: rows.length - rows.filter((r: Row) => r.name && r.phone).length, ids, name: already[0] || '' }
    }

    // Only the changes are sent, so two hosts can work on the same evening
    case 'came': {
      const e = { label: text(b.label, 60), date: String(b.date || '') }, add = new Set(Array.isArray(b.add) ? b.add : []), drop = new Set(Array.isArray(b.drop) ? b.drop : [])
      if (!e.label || !isDate(e.date) || e.date > env.today) throw new Oops('Say which evening, and when it was.')
      await everyTen((await s.all('people', own)).filter(p => add.has(p.id) || drop.has(p.id)), p => s.set('people', { id: p.id, ...own }, add.has(p.id) ? { status: 'attended', attended: withEvening(p, e) } : { attended: (p.attended || []).filter((a: Row) => a.date !== e.date) }))
      const list = await history()
      if (!list.some(x => x.date === e.date) && !(await onSite(e.date))) await keep([...list, { ...e, listed: [] }])
      return {}
    }

    case 'past_save': {
      const e = { label: text(b.label, 60), date: String(b.date || '') }, was = b.was ? String(b.was) : '', list = await history()
      if (!e.label) throw new Oops('What was it called?')
      if (!isDate(e.date)) throw new Oops('When was it?')
      if (e.date >= env.today) throw new Oops("That day hasn't passed yet, so add it as a coming edition.")
      if (was && await onSite(was)) throw new Oops('Change this one under its own details.')
      const people = await s.all('people', own)
      if (e.date !== was && (list.some(x => x.date === e.date) || await onSite(e.date) || people.some(p => (p.attended || []).some((a: Row) => a.date === e.date)))) throw new Oops('You already have an evening on that day.')
      if (was) await everyTen(people.filter(p => (p.attended || []).some((a: Row) => a.date === was)), p => s.set('people', { id: p.id, ...own }, { attended: withEvening({ attended: p.attended.filter((a: Row) => a.date !== was) }, e) }))
      const old = list.find(x => x.date === was)
      await keep([...list.filter(x => x.date !== was), { ...old, ...e, listed: old?.listed || [] }])
      return e
    }

    case 'past_drop': {
      const date = String(b.date || '')
      if (await onSite(date)) throw new Oops("This one is an edition on the site, so it can't be removed here.")
      await everyTen((await s.all('people', own)).filter(p => (p.attended || []).some((a: Row) => a.date === date)), p => s.set('people', { id: p.id, ...own }, { attended: p.attended.filter((a: Row) => a.date !== date) }))
      await keep((await history()).filter(x => x.date !== date))
      return {}
    }
  }
  return null
}
