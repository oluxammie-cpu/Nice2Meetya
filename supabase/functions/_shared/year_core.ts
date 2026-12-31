// Between evenings: the calendar, coffee groups, the after-room and topics.
import { Oops, text, one, isDate, type Row, type Store, type Env } from './core.ts'
import { addDays } from './terms.ts'
import { TOPICS } from './starters.ts'
import { arrange, cleanKit } from './evening_core.ts'

/* ─────────── The after-room: one post every Thursday, in a four-week cycle ─────────── */
export const KINDS = ['question', 'member', 'help', 'together']
const START = '2027-01-07' // a Thursday; the cycle counts from here
const kindOn = (date: string) => KINDS[(((Math.round((Date.parse(date) - Date.parse(START)) / 6048e5)) % 4) + 4) % 4]
export const thursdayFrom = (d: string) => addDays(d, (4 - new Date(d + 'T00:00:00Z').getUTCDay() + 7) % 7)
const STARTERS: Row = {
  question: "Good evening, good people. Here's one for tonight: what is something you believed about your work five years ago that you no longer do?\n\nI'll go first in the comments; do drop yours too.",
  member: '',
  help: "It's that Thursday again: who can help?\n\nTell us one thing you could use a hand with - a contact, an opinion, a good artisan, anything but money. And if you can help someone who has asked, please say so; you never know what you may be starting.",
  together: "Who's up for something this weekend or next? A walk, a match, a show, food somewhere new.\n\nIf you're going somewhere already, say where and when, and let people join you. Everyone sorts out their own bill.",
}

/* ─────────── Topics ─────────── */
export async function noteTopic(s: Store, p: Row, words: unknown, bookingId: string | null = null) {
  const w = text(words)
  const old = bookingId ? await one(s, 'topics', { booking_id: bookingId }) : null
  if (old) { if (w) await s.set('topics', { id: old.id }, { words: w }); else await s.drop('topics', { id: old.id }) }
  else if (w) await s.add('topics', { organiser_id: p.organiser_id, person_id: p.id, booking_id: bookingId, words: w })
}

const whole = (v: unknown) => { const n = Math.round(Number(v)); return v === '' || v == null || !Number.isFinite(n) || n < 0 ? null : Math.min(n, 9999) }

export async function yearHost(s: Store, org: string, b: Row, env: Env) {
  const own = { organiser_id: org }
  switch (b.action) {
    /* The calendar */
    case 'plan_save': {
      const title = text(b.title, 120), k = text(b.key, 90)
      if (!k && !title) throw new Oops('Say what it is.')
      if (b.date && !isDate(b.date)) throw new Oops('Choose a date.')
      if (!k && !b.date) throw new Oops('Choose a date.')
      const row = { title, date: b.date || null, done: !!b.done }
      const old = b.id ? await one(s, 'plans', { id: b.id, ...own }) : k ? await one(s, 'plans', { key: k, ...own }) : null
      if (old) await s.set('plans', { id: old.id }, row); else await s.add('plans', { ...own, key: k, ...row })
      return true
    }
    case 'plan_drop': await s.drop('plans', { id: b.id, ...own }); return true

    /* Coffee groups */
    case 'coffee_suggest': {
      const ed = await one(s, 'editions', { id: b.edition_id, ...own })
      if (!ed) throw new Oops('That edition is not on your list.')
      if ((await s.all('coffees', { edition_id: ed.id })).some(c => c.date)) throw new Oops('You have already set a date for one of these groups, so they stay as they are.')
      const here = (await s.all('bookings', { edition_id: ed.id, status: 'reserved' })).filter(x => x.arrived_at).map(x => x.person_id)
      if (here.length < 3) throw new Oops('Coffee groups need at least three people who came.')
      const [wishes, seats, people] = await Promise.all([s.all('wishes', { edition_id: ed.id }), s.all('seats', { edition_id: ed.id }), s.all('people', own)])
      const want = new Set(wishes.filter(w => w.other_id).map(w => w.person_id + w.other_id)), area = new Map(people.map(p => [p.id, p.area]))
      const at = new Map<string, Set<string>>()
      for (const x of seats) at.set(x.person_id, (at.get(x.person_id) || new Set()).add(x.round + '/' + x.table_no))
      const pair = (a: string, c: string) => (want.has(a + c) ? -6 : 0) + (want.has(c + a) ? -6 : 0)
        + (area.get(a) && area.get(c) && area.get(a) !== area.get(c) ? 4 : 0) + ([...(at.get(a) || [])].some(r => at.get(c)?.has(r)) ? 1 : 0)
      const groups = arrange(here, Math.ceil(here.length / 5), pair)
      await s.drop('coffees', { edition_id: ed.id })
      for (const g of groups) { const c = await s.add('coffees', { ...own, edition_id: ed.id }); for (const id of g) await s.add('coffee_people', { ...own, coffee_id: c.id, person_id: id }) }
      return true
    }
    case 'coffee_save': {
      if (b.date && !isDate(b.date)) throw new Oops('Choose a date.')
      const old = await one(s, 'coffees', { id: b.id, ...own })
      if (!old) throw new Oops('That group is gone.')
      const row = { date: b.date || null, at_time: text(b.at_time, 20), place: text(b.place, 160) }
      await s.set('coffees', { id: old.id }, row)
      if (old.date && old.date !== row.date) await s.set('coffee_people', { coffee_id: old.id }, { answer: '' }) // a new day needs a new answer
      return true
    }
    case 'coffee_shift': {
      const c = await one(s, 'coffees', { id: b.to, ...own }), x = await one(s, 'coffee_people', { id: b.id, ...own })
      if (!c || !x) throw new Oops('That group is gone.')
      await s.set('coffee_people', { id: x.id }, { coffee_id: c.id, answer: '' }); return true
    }

    /* The after-room */
    case 'posts_ready': {
      const have = new Set((await s.all('posts', own)).map(p => p.date))
      for (let i = 0, d = thursdayFrom(env.today); i < 4; i++, d = addDays(d, 7)) if (!have.has(d)) { const kind = kindOn(d); await s.add('posts', { ...own, date: d, kind, body: STARTERS[kind] }) }
      return true
    }
    case 'post_save': {
      const patch: Row = {}
      if ('body' in b) patch.body = text(b.body, 2000)
      if ('posted' in b) patch.posted_at = b.posted ? env.now : null
      if ('replies' in b) patch.replies = whole(b.replies)
      if (Object.keys(patch).length) await s.set('posts', { id: b.id, ...own }, patch)
      return true
    }

    /* Topics */
    case 'topic_add': if (!text(b.words)) throw new Oops('Write the topic.'); await s.add('topics', { ...own, words: text(b.words) }); return true
    case 'topic_group': {
      let id = b.heading_id || null
      if (!id && text(b.heading, 80)) id = (await s.all('headings', own)).find(h => h.name.toLowerCase() === text(b.heading, 80).toLowerCase())?.id || (await s.add('headings', { ...own, name: text(b.heading, 80) })).id
      if (id && !(await one(s, 'headings', { id, ...own }))) throw new Oops('That group is gone.')
      await s.set('topics', { id: b.id, ...own }, { heading_id: id }); return true
    }
    case 'topic_drop': await s.drop('topics', { id: b.id, ...own }); return true
    case 'votes': await s.set('headings', { id: b.id, ...own }, { votes: whole(b.votes) }); return true
    case 'ballot': { // the themes members are voting on; no votes yet
      const names = [...new Set((Array.isArray(b.names) ? b.names : []).map((x: unknown) => text(x, 80)).filter(Boolean))] as string[]
      if (names.length < 2 || names.length > 4) throw new Oops('Choose at least two different themes.')
      const all = await s.all('headings', own)
      for (const h of all) if (h.votes != null && !names.includes(h.name)) await s.set('headings', { id: h.id }, { votes: null })
      for (const name of names) { const h = all.find(x => x.name === name); if (!h) await s.add('headings', { ...own, name, votes: 0 }); else if (h.votes == null) await s.set('headings', { id: h.id }, { votes: 0 }) }
      return true
    }
    case 'use_theme': { // the winner becomes the theme and brings its questions, pairs and missions
      const ed = await one(s, 'editions', { id: b.edition_id, ...own }), theme = text(b.theme, 80)
      if (!ed || !theme) throw new Oops('Choose the edition.')
      if (ed.stage) throw new Oops('That evening has started already.')
      await s.set('editions', { id: ed.id }, { theme, about: text(b.about, 200), kit: cleanKit({ ...ed.kit, ...b.kit }) })
      for (const x of await s.all('headings', own)) if (x.votes != null) await s.set('headings', { id: x.id }, { votes: null })
      return true
    }
  }
  return false
}

export async function yearGuest(s: Store, p: Row, a: Row, env: Env) {
  switch (a.action) {
    case 'suggest':
      if (a.off) { await s.drop('topics', { person_id: p.id, words: text(a.words) }); return true } // changed their mind
      if (p.status !== 'attended') throw new Oops('Members suggest themes after their first evening.')
      if (!text(a.words)) throw new Oops('Tell us the theme.')
      if ((await s.all('topics', { person_id: p.id })).length >= 20) throw new Oops("You've sent plenty for now, thank you.")
      if (TOPICS.includes(a.words)) { // one tap, once each, already sorted
        const h = (await s.all('headings', { organiser_id: p.organiser_id })).find(x => x.name.toLowerCase() === a.words.toLowerCase()) || await s.add('headings', { organiser_id: p.organiser_id, name: a.words })
        if (!(await one(s, 'topics', { person_id: p.id, words: a.words }))) await s.add('topics', { organiser_id: p.organiser_id, person_id: p.id, words: a.words, heading_id: h.id })
      } else await noteTopic(s, p, a.words)
      return true
    case 'coffee': {
      const x = await one(s, 'coffee_people', { coffee_id: a.id, person_id: p.id })
      if (!x) throw new Oops("That coffee isn't yours.")
      await s.set('coffee_people', { id: x.id }, { answer: a.answer === 'yes' ? 'yes' : 'no' }); return true
    }
  }
  return false
}
