// Filling in the past: the evenings someone came to, who brought them, and what a dinner cost
import { Oops, text, one, type Row, type Store, type Env } from './core.ts'
import { AREAS } from './terms.ts'
const HOW = ['person', 'us', 'asked', 'unknown']

export async function historyHost(s: Store, org: string, b: Row, env: Env) {
  const own = { organiser_id: org }
  switch (b.action) {
    case 'history': {
      const p = await one(s, 'people', { id: b.id, ...own })
      if (!p) throw new Oops('They are no longer on your list.')
      const evenings = (Array.isArray(b.evenings) ? b.evenings : []).map((e: Row) => ({ label: text(e?.label, 60), date: String(e?.date || '') })).filter((e: Row) => e.label && /^\d{4}-\d{2}-\d{2}$/.test(e.date)).slice(0, 200)
      const attended = [...new Map(evenings.map((e: Row) => [e.label + e.date, e])).values()].sort((a: any, z: any) => a.date.localeCompare(z.date))
      const how = HOW.includes(b.how) ? b.how : '', by = how === 'person' ? await one(s, 'people', { id: b.brought_by, ...own }) : null
      if (how === 'person' && (!by || by.id === p.id)) throw new Oops('Choose who brought them.')
      await s.set('people', { id: p.id }, { attended, came_how: how, brought_by: by?.id || null, came_through: by?.name || (how ? '' : p.came_through), history_at: env.now, ...(b.area === '' || AREAS.includes(b.area) ? { area: b.area } : {}), ...(attended.length ? { status: 'attended' } : {}) })
      return true
    }
    case 'food_cost': {
      const naira = Math.round(Number(String(b.naira ?? '').replace(/[^\d.]/g, '')))
      if (!(naira >= 0 && naira <= 100000000)) throw new Oops("That amount doesn't look right.")
      await s.set('editions', { id: b.edition_id, ...own }, { food_kobo: naira ? naira * 100 : null }); return true
    }
  }
  return false
}
