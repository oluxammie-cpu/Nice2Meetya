// Public registration API. Actions: lookup · start · status
import { cors, json, fail, db, normPhone, token, firstName, validEmail, paystack, settle, cardFee } from '../_shared/common.ts'

const HOLD_MINUTES = 30 // an unpaid guest checkout holds a seat this long
const GUEST_HOLD_HOURS = 48 // a named guest has this long to pay before the seat goes back to their host

const holdUntil = (ed: any) => {
  const t = Date.now() + GUEST_HOLD_HOURS * 3600_000
  const close = ed.orders_close_at ? new Date(ed.orders_close_at).getTime() : Infinity
  return new Date(Math.min(t, close)).toISOString()
}
const heldLabel = (iso: string) => new Date(iso).toLocaleString('en-GB', {
  weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', hour12: true, timeZone: 'Africa/Lagos',
})

async function findInvite(tok: string, kind: string) {
  const col = kind === 'guest' ? 'guest_token' : 'token'
  const { data } = await db.from('reg_invites')
    .select('id, token, guest_token, revoked, alumni:alumni_id(id, name, phone), edition:edition_id(*)')
    .eq(col, String(tok || '').trim().toLowerCase()).maybeSingle()
  if (!data || data.revoked) return null
  return data as any
}

async function menuFor(editionId: string) {
  const { data } = await db.from('reg_menu_items')
    .select('id, category, name, description, price_kobo, options, is_meal, is_drink, covers_guests')
    .eq('edition_id', editionId).eq('active', true).order('sort').order('name')
  return data || []
}

// A guest seat is a pass: the alumnus names the guest and their number; the link only works with that number
async function findPass(tok: string) {
  const { data } = await db.from('reg_guest_passes')
    .select('id, name, phone, token, expires_at, invite:invite_id(id, token, revoked, alumni:alumni_id(id, name, phone), edition:edition_id(*))')
    .eq('token', String(tok || '').trim().toLowerCase()).maybeSingle()
  const p = data as any
  if (!p || !p.invite || p.invite.revoked) return null
  return p
}

async function passStatus(passId: string, expiresAt: string | null = null) {
  const since = new Date(Date.now() - HOLD_MINUTES * 60_000).toISOString()
  const { data } = await db.from('reg_registrations').select('status, created_at')
    .eq('pass_id', passId).in('status', ['paid', 'pending'])
  const rows = data || []
  if (rows.some(r => r.status === 'paid')) return 'confirmed'
  if (rows.some(r => r.created_at > since)) return 'paying'
  if (expiresAt && new Date(expiresAt) < new Date()) return 'expired'
  return 'invited'
}

// The alumnus's named guests, with where each one stands
async function guestList(inviteId: string) {
  const { data } = await db.from('reg_guest_passes').select('id, name, phone, token, expires_at, sent_at, reminders')
    .eq('invite_id', inviteId).order('created_at')
  const out = []
  for (const p of data || []) out.push({
    name: p.name, phone: p.phone, token: p.token,
    status: await passStatus(p.id, p.expires_at), held: p.expires_at ? heldLabel(p.expires_at) : null,
    sent: !!p.sent_at, reminders: p.reminders || 0,
  })
  return out
}

// What the alumnus has paid for on their guests' behalf: each platter feeds 2 guests,
// and each dish or drink ordered "for your guests" covers one guest's dish or drink
const SEATS_PER_PLATTER = 2

async function paidGuests(inviteId: string) {
  const { count } = await db.from('reg_registrations').select('id', { count: 'exact', head: true })
    .eq('invite_id', inviteId).eq('kind', 'guest').eq('status', 'paid')
  return count || 0
}

async function coverage(inviteId: string) {
  const { data } = await db.from('reg_registrations')
    .select('items:reg_order_items(qty, for_guests, item:menu_item_id(covers_guests, is_meal, is_drink))')
    .eq('invite_id', inviteId).eq('kind', 'alumni').eq('status', 'paid').maybeSingle()
  const items = ((data as any)?.items || []) as any[]
  let meals = 0, drinks = 0
  for (const i of items) {
    if (i.item?.covers_guests) meals += i.qty * SEATS_PER_PLATTER
    else if (i.for_guests && i.item?.is_drink) drinks += i.qty
    else if (i.for_guests && i.item?.is_meal !== false) meals += i.qty
  }
  const paid = await paidGuests(inviteId)
  return { meal: meals > paid, drink: drinks > paid }
}

async function alumnusPaid(inviteId: string) {
  const { data } = await db.from('reg_registrations')
    .select('id').eq('invite_id', inviteId).eq('kind', 'alumni').eq('status', 'paid').maybeSingle()
  return !!data
}

const ordersOpen = (ed: any) => ed.is_open && (!ed.orders_close_at || new Date(ed.orders_close_at) > new Date())

// Seats taken in the room: paid, plus checkouts still inside the hold window
// (a person retrying their own checkout doesn't count against themselves)
async function seatsTaken(editionId: string, exceptPhone = '') {
  const since = new Date(Date.now() - HOLD_MINUTES * 60_000).toISOString()
  const { data } = await db.from('reg_registrations').select('status, created_at, phone')
    .eq('edition_id', editionId).in('status', ['paid', 'pending'])
  return (data || []).filter(r => r.phone !== exceptPhone && (r.status === 'paid' || r.created_at > since)).length
}
const roomFull = async (ed: any, exceptPhone = '') => !!ed.max_seats && await seatsTaken(ed.id, exceptPhone) >= ed.max_seats

function publicEdition(ed: any) {
  return {
    title: ed.title, theme: ed.theme, line: ed.line, date_label: ed.date_label,
    guest_fee_kobo: ed.guest_fee_kobo, guests_per_alumnus: ed.guests_per_alumnus,
    open: ordersOpen(ed),
    close_label: ed.orders_close_at ? new Date(ed.orders_close_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', timeZone: 'Africa/Lagos' }) : null,
  }
}

async function lookup(body: any) {
  const kind = body.kind === 'guest' ? 'guest' : 'alumni'
  const inv = await findInvite(body.token, kind)
  if (!inv) return fail('This link is not valid.', 404)
  const ed = inv.edition
  const out: any = { kind, edition: publicEdition(ed), menu: await menuFor(ed.id), full: await roomFull(ed) }

  if (kind === 'alumni') {
    out.firstName = firstName(inv.alumni.name)
    out.confirmed = await alumnusPaid(inv.id)
    if (out.confirmed) {
      out.alumniToken = inv.token
      out.guests = await guestList(inv.id)
      const cov = await coverage(inv.id)
      out.tableCovered = cov.meal
      out.drinkCovered = cov.drink
      out.venue_label = ed.venue_label
    }
  }
  return json(out)
}

async function guestLookup(body: any) {
  const pass = await findPass(body.token)
  if (!pass) {
    // A shared guest link from before seats were named
    const { data: old } = await db.from('reg_invites').select('id').eq('guest_token', String(body.token || '').trim().toLowerCase()).maybeSingle()
    return fail(old ? 'This link has changed. Ask the person who invited you to send your personal link.' : 'This link is not valid.', 404)
  }
  const ed = pass.invite.edition
  const status = await passStatus(pass.id, pass.expires_at)
  if (status === 'expired') return fail(`Your seat was kept for you until ${heldLabel(pass.expires_at)}. If you'd still like to come, let ${firstName(pass.invite.alumni.name)} know; if it's still free, it can be reopened for you.`, 410)
  return json({
    heldUntil: pass.expires_at ? heldLabel(pass.expires_at) : null,
    kind: 'guest', edition: publicEdition(ed), menu: await menuFor(ed.id), full: await roomFull(ed),
    hostFirstName: firstName(pass.invite.alumni.name), guestName: pass.name,
    phoneEnds: String(pass.phone).slice(-4),
    seatsLeft: status === 'confirmed' ? 0 : 1,
    ...(c => ({ tableCovered: c.meal, drinkCovered: c.drink }))(await coverage(pass.invite.id)),
  })
}

// Alumni manage their named guests. The alumni link plus the alumnus's own number prove it's them.
async function alumnusFor(body: any) {
  const inv = await findInvite(body.token, 'alumni')
  if (!inv) return { err: fail('This link is not valid.', 404) }
  if (!await alumnusPaid(inv.id)) return { err: fail('Confirm your own seat first.') }
  if (normPhone(body.me) !== inv.alumni.phone) return { err: fail("Enter your own number, the one you registered with, to confirm it's you.") }
  return { inv }
}

async function addGuest(body: any) {
  const { inv, err } = await alumnusFor(body); if (err) return err
  const ed = inv.edition
  if (!ordersOpen(ed)) return fail('Registration for this edition has closed.')
  const name = String(body.name || '').trim().replace(/\s+/g, ' ')
  if (name.length < 3) return fail("Enter your guest's full name.")
  const phone = normPhone(body.phone)
  if (!phone) return fail("Enter your guest's phone number.")
  if (phone === inv.alumni.phone) return fail('That is your own number. Enter your guest\'s.')
  // Guests widen the circle: nobody already on the alumni list, and nobody another alumnus has named
  const { data: alum } = await db.from('alumni').select('id').eq('phone', phone).maybeSingle()
  if (alum) return fail("That number belongs to someone already on our list, so they'll get their own invite. Bring someone new.")
  const { data: taken } = await db.from('reg_guest_passes').select('invite_id').eq('phone', phone)
  if ((taken || []).some((t: any) => t.invite_id !== inv.id)) return fail('Someone else has already saved a seat for this person. Bring someone new.')
  const { count } = await db.from('reg_guest_passes').select('id', { count: 'exact', head: true }).eq('invite_id', inv.id)
  if ((count || 0) >= ed.guests_per_alumnus) return fail('Both your guest seats are already named.')
  const { error } = await db.from('reg_guest_passes').insert({ invite_id: inv.id, name, phone, token: token(12), expires_at: holdUntil(ed) })
  if (error) return fail(/duplicate|unique/i.test(error.message) ? 'You have already saved a seat for that number.' : 'Could not save the seat. Try again.')
  return json({ guests: await guestList(inv.id) })
}

async function removeGuest(body: any) {
  const { inv, err } = await alumnusFor(body); if (err) return err
  const { data: pass } = await db.from('reg_guest_passes').select('id').eq('invite_id', inv.id).eq('token', String(body.pass || '')).maybeSingle()
  if (!pass) return fail('That seat was not found.', 404)
  if (await passStatus(pass.id) === 'confirmed') return fail('That guest has paid, so the seat is theirs.')
  await db.from('reg_registrations').update({ status: 'cancelled' }).eq('pass_id', pass.id).eq('status', 'pending')
  await db.from('reg_guest_passes').delete().eq('id', pass.id)
  return json({ guests: await guestList(inv.id) })
}

// Give a named guest a fresh hold, from now
async function renewGuest(body: any) {
  const { inv, err } = await alumnusFor(body); if (err) return err
  if (!ordersOpen(inv.edition)) return fail('Registration for this edition has closed.')
  const { data: pass } = await db.from('reg_guest_passes').select('id').eq('invite_id', inv.id).eq('token', String(body.pass || '')).maybeSingle()
  if (!pass) return fail('That seat was not found.', 404)
  if (await passStatus(pass.id) === 'confirmed') return fail('That guest has already paid.')
  await db.from('reg_guest_passes').update({ expires_at: holdUntil(inv.edition) }).eq('id', pass.id)
  return json({ guests: await guestList(inv.id) })
}

// The alumnus tapped Send or Remind on a guest card. The alumni link is enough here: it only records a tap.
async function markPass(body: any) {
  const inv = await findInvite(body.token, 'alumni')
  if (!inv) return fail('This link is not valid.', 404)
  const { data: pass } = await db.from('reg_guest_passes').select('id, sent_at, reminders').eq('invite_id', inv.id).eq('token', String(body.pass || '')).maybeSingle()
  if (!pass) return fail('That seat was not found.', 404)
  const now = new Date().toISOString()
  await db.from('reg_guest_passes').update(pass.sent_at
    ? { reminded_at: now, reminders: (pass.reminders || 0) + 1 }
    : { sent_at: now }).eq('id', pass.id)
  return json({ guests: await guestList(inv.id) })
}

async function start(body: any) {
  const kind = body.kind === 'guest' ? 'guest' : 'alumni'
  const pass = kind === 'guest' ? await findPass(body.token) : null
  const inv = kind === 'guest' ? pass?.invite : await findInvite(body.token, kind)
  if (!inv) return fail('This link is not valid.', 404)
  const ed = inv.edition
  if (!ordersOpen(ed)) return fail('Registration for this edition has closed.')

  const phone = normPhone(body.phone)
  if (!phone) return fail('Enter a valid phone number.')
  const email = String(body.email || '').trim().toLowerCase()
  if (!validEmail(email)) return fail('Enter a valid email for your receipt.')

  let name: string
  let entry = 0
  if (kind === 'alumni') {
    if (phone !== inv.alumni.phone) return fail("That number doesn't match the one we have for you.")
    if (await alumnusPaid(inv.id)) return fail("You're already confirmed.")
    name = inv.alumni.name
  } else {
    if (phone !== pass.phone) return fail(`This seat was saved for a different number. Use the number ${firstName(inv.alumni.name)} has for you.`)
    const ps = await passStatus(pass.id, pass.expires_at)
    if (ps === 'confirmed') return fail("You're already confirmed.")
    if (ps === 'expired') return fail(`Your seat was kept for you until ${heldLabel(pass.expires_at)}. If you'd still like to come, let ${firstName(inv.alumni.name)} know; if it's still free, it can be reopened for you.`)
    const { data: alum } = await db.from('alumni').select('id').eq('phone', phone).maybeSingle()
    if (alum) return fail("You're on our alumni list, so you'll get your own invite. This seat is for someone new.")
    name = pass.name
    entry = ed.guest_fee_kobo
  }

  const { data: already } = await db.from('reg_registrations')
    .select('id').eq('edition_id', ed.id).eq('phone', phone).eq('status', 'paid').maybeSingle()
  if (already) return fail('This number is already confirmed for this edition.')
  if (await roomFull(ed, phone)) return fail('The room is full. Every seat has been taken.')

  // Food: priced server-side, never trust the browser's totals
  const parse = (arr: any) => (Array.isArray(arr) ? arr : []).slice(0, 80)
    .map((i: any) => ({
      id: String(i.id), qty: Math.floor(Number(i.qty)),
      picks: Array.isArray(i.picks) ? i.picks.map((p: any) => String(p)) : [],
    }))
    .filter((i: any) => i.qty > 0)
  const wanted = parse(body.items)
  const forGuests = kind === 'alumni' ? parse(body.guestItems) : []
  const cov = kind === 'guest' ? await coverage(inv.id) : { meal: false, drink: false }
  const covered = cov.meal
  if (!wanted.length && !(cov.meal && cov.drink)) return fail('Choose a dish to go with your seat.')
  const perDish: Record<string, number> = {}
  wanted.forEach((w: any) => { perDish[w.id] = (perDish[w.id] || 0) + w.qty })
  if (Object.values(perDish).some(n => n > 5)) return fail('Maximum of 5 of any item.')

  const menu = await menuFor(ed.id)
  const build = (list: any[], guest: boolean): { err?: string, lines?: any[] } => {
    const merged = new Map<string, any>()
    for (const w of list) {
      const m: any = menu.find(x => x.id === w.id)
      if (!m) return { err: 'Part of your order is no longer on the menu. Refresh and try again.' }
      if (guest && (m.covers_guests || (!m.is_drink && m.is_meal === false))) return { err: 'Only dishes and drinks can be ordered for your guests.' }
      const opts = Array.isArray(m.options) ? m.options : []
      if (opts.length) {
        const ok = w.picks.length === opts.length && opts.every((o: any, k: number) => (o.choices || []).includes(w.picks[k]))
        if (!ok) return { err: `Choose your ${opts.map((o: any) => o.label.toLowerCase()).join(' and ')} for ${m.name}.` }
      }
      const name = (opts.length ? `${m.name} (${w.picks.join(', ')})` : m.name) + (guest ? ' · for guest' : '')
      const key = `${m.id}|${name}`
      const line = merged.get(key) || { menu_item_id: m.id, name, qty: 0, unit_kobo: m.price_kobo, for_guests: guest, is_meal: m.is_meal !== false, is_drink: !!m.is_drink }
      line.qty += w.qty
      merged.set(key, line)
    }
    return { lines: [...merged.values()] }
  }
  const own = build(wanted, false); if (own.err) return fail(own.err)
  const extra = build(forGuests, true); if (extra.err) return fail(extra.err)
  const all = own.lines!
  if (!covered && !all.some(l => l.is_meal)) return fail('Everyone eats together, so add a dish to your order.')
  if (!cov.drink && menu.some((m: any) => m.is_drink) && !all.some(l => l.is_drink)) return fail('Add a drink to your order.')
  const gMeals = extra.lines!.filter(l => l.is_meal && !l.is_drink).reduce((t, l) => t + l.qty, 0)
  const gDrinks = extra.lines!.filter(l => l.is_drink).reduce((t, l) => t + l.qty, 0)
  if (gMeals > ed.guests_per_alumnus || gDrinks > ed.guests_per_alumnus)
    return fail(`For your guests, choose up to ${ed.guests_per_alumnus} dishes and ${ed.guests_per_alumnus} drinks.`)
  const lines = [...all, ...extra.lines!].map(({ is_meal, is_drink, ...l }) => l)
  const food = lines.reduce((s: number, l: any) => s + l.qty * l.unit_kobo, 0)
  const fee = cardFee(entry + food)
  const total = entry + food + fee

  const reference = `N2MY-${ed.slug.toUpperCase()}-${token(10).toUpperCase()}`
  const { data: reg, error } = await db.from('reg_registrations').insert({
    edition_id: ed.id, invite_id: inv.id, pass_id: pass?.id || null, kind, name, phone, email,
    about: String(body.about || '').slice(0, 280),
    entry_kobo: entry, food_kobo: food, fee_kobo: fee, total_kobo: total, reference,
  }).select('id').single()
  if (error) return fail('Could not start registration. Try again.', 500)
  if (lines.length) await db.from('reg_order_items').insert(lines.map((l: any) => ({ ...l, registration_id: reg.id })))

  const site = Deno.env.get('SITE_URL') || 'https://maisondeslesnobles.com'
  try {
    const tx = await paystack('/transaction/initialize', {
      method: 'POST',
      body: JSON.stringify({
        email, amount: total, currency: 'NGN', reference,
        callback_url: `${site}/ix/done`,
        metadata: { kind, name, edition: ed.slug, cancel_action: `${site}/ix/${kind === 'guest' ? 'g/' + pass.token : inv.token}` },
      }),
    })
    return json({ authorization_url: tx.authorization_url, reference })
  } catch (e) {
    await db.from('reg_registrations').update({ status: 'cancelled' }).eq('id', reg.id)
    console.error('Paystack init failed', (e as Error).message)
    return fail('Payment could not be started. Try again shortly.', 502)
  }
}

async function status(body: any) {
  const reference = String(body.reference || '')
  const result = await settle(reference).catch(() => ({ status: 'pending' as const }))
  if (result.status === 'unknown') return fail('Registration not found.', 404)

  const { data: reg } = await db.from('reg_registrations')
    .select('kind, name, total_kobo, entry_kobo, food_kobo, fee_kobo, invite:invite_id(id, token, guest_token), edition:edition_id(*), items:reg_order_items(name, qty, unit_kobo)')
    .eq('reference', reference).single()
  const r = reg as any
  const out: any = {
    status: result.status, kind: r.kind, firstName: firstName(r.name),
    edition: publicEdition(r.edition), items: r.items,
    entry_kobo: r.entry_kobo, food_kobo: r.food_kobo, fee_kobo: r.fee_kobo, total_kobo: r.total_kobo,
  }
  if (result.status === 'paid') {
    out.venue_label = r.edition.venue_label
    if (r.kind === 'alumni') {
      out.alumniToken = r.invite.token
      const cov = await coverage(r.invite.id)
      out.tableCovered = cov.meal; out.drinkCovered = cov.drink
    }
    out.backToken = r.kind === 'alumni' ? r.invite.token : null
  }
  return json(out)
}

Deno.serve(async req => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })
  if (req.method !== 'POST') return fail('Method not allowed', 405)
  try {
    const body = await req.json()
    if (body.action === 'lookup') return body.kind === 'guest' ? await guestLookup(body) : await lookup(body)
    if (body.action === 'add_guest') return await addGuest(body)
    if (body.action === 'remove_guest') return await removeGuest(body)
    if (body.action === 'renew_guest') return await renewGuest(body)
    if (body.action === 'mark_pass') return await markPass(body)
    if (body.action === 'start') return await start(body)
    if (body.action === 'status') return await status(body)
    return fail('Unknown action')
  } catch (e) {
    console.error(e)
    return fail('Something went wrong.', 500)
  }
})
