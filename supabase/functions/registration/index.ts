// Public registration API. Actions: lookup · start · status
import { cors, json, fail, db, normPhone, token, firstName, validEmail, paystack, settle, cardFee } from '../_shared/common.ts'

const HOLD_MINUTES = 30 // an unpaid guest checkout holds a seat this long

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
    .select('id, category, name, description, price_kobo, options, is_meal, is_drink')
    .eq('edition_id', editionId).eq('active', true).order('sort').order('name')
  return data || []
}

async function guestSeatsTaken(inviteId: string) {
  const since = new Date(Date.now() - HOLD_MINUTES * 60_000).toISOString()
  const { data } = await db.from('reg_registrations')
    .select('status, created_at').eq('invite_id', inviteId).eq('kind', 'guest')
    .in('status', ['paid', 'pending'])
  return (data || []).filter(r => r.status === 'paid' || r.created_at > since).length
}

// Who has taken a seat on this alumnus's guest link: confirmed, or mid-payment within the hold window
async function guestList(inviteId: string) {
  const since = new Date(Date.now() - HOLD_MINUTES * 60_000).toISOString()
  const { data } = await db.from('reg_registrations')
    .select('name, status, created_at').eq('invite_id', inviteId).eq('kind', 'guest')
    .in('status', ['paid', 'pending']).order('created_at')
  return (data || [])
    .filter(r => r.status === 'paid' || r.created_at > since)
    .map(r => ({ name: r.name, status: r.status === 'paid' ? 'confirmed' : 'paying' }))
}

// Each platter the alumnus paid for covers this many of their guests' food
const SEATS_PER_PLATTER = 2

async function platterSeats(inviteId: string) {
  const { data } = await db.from('reg_registrations')
    .select('items:reg_order_items(qty, item:menu_item_id(covers_guests))')
    .eq('invite_id', inviteId).eq('kind', 'alumni').eq('status', 'paid').maybeSingle()
  const items = ((data as any)?.items || []) as any[]
  return items.filter(i => i.item?.covers_guests).reduce((t, i) => t + i.qty, 0) * SEATS_PER_PLATTER
}

async function paidGuests(inviteId: string) {
  const { count } = await db.from('reg_registrations').select('id', { count: 'exact', head: true })
    .eq('invite_id', inviteId).eq('kind', 'guest').eq('status', 'paid')
  return count || 0
}

const tableCovered = async (inviteId: string) => await platterSeats(inviteId) > await paidGuests(inviteId)

async function alumnusPaid(inviteId: string) {
  const { data } = await db.from('reg_registrations')
    .select('id').eq('invite_id', inviteId).eq('kind', 'alumni').eq('status', 'paid').maybeSingle()
  return !!data
}

const ordersOpen = (ed: any) => ed.is_open && (!ed.orders_close_at || new Date(ed.orders_close_at) > new Date())

function publicEdition(ed: any) {
  return {
    title: ed.title, theme: ed.theme, line: ed.line, date_label: ed.date_label,
    guest_fee_kobo: ed.guest_fee_kobo, guests_per_alumnus: ed.guests_per_alumnus,
    open: ordersOpen(ed),
  }
}

async function lookup(body: any) {
  const kind = body.kind === 'guest' ? 'guest' : 'alumni'
  const inv = await findInvite(body.token, kind)
  if (!inv) return fail('This link is not valid.', 404)
  const ed = inv.edition
  const out: any = { kind, edition: publicEdition(ed), menu: await menuFor(ed.id) }

  if (kind === 'alumni') {
    out.firstName = firstName(inv.alumni.name)
    out.confirmed = await alumnusPaid(inv.id)
    if (out.confirmed) {
      out.guestToken = inv.guest_token
      out.guests = await guestList(inv.id)
      out.guestSeatsTaken = out.guests.length
      out.tableCovered = await tableCovered(inv.id)
      out.venue_label = ed.venue_label
    }
  } else {
    out.hostFirstName = firstName(inv.alumni.name)
    out.seatsLeft = Math.max(0, ed.guests_per_alumnus - await guestSeatsTaken(inv.id))
    out.tableCovered = await tableCovered(inv.id)
  }
  return json(out)
}

async function start(body: any) {
  const kind = body.kind === 'guest' ? 'guest' : 'alumni'
  const inv = await findInvite(body.token, kind)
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
    name = String(body.name || '').trim().replace(/\s+/g, ' ')
    if (name.length < 3) return fail('Enter your full name.')
    if (phone === inv.alumni.phone) return fail('This seat is for a guest.')
    if (await guestSeatsTaken(inv.id) >= ed.guests_per_alumnus) return fail('Both seats on this link are taken.')
    entry = ed.guest_fee_kobo
  }

  const { data: already } = await db.from('reg_registrations')
    .select('id').eq('edition_id', ed.id).eq('phone', phone).eq('status', 'paid').maybeSingle()
  if (already) return fail('This number is already confirmed for this edition.')

  // Food: priced server-side, never trust the browser's totals
  const wanted = (Array.isArray(body.items) ? body.items : []).slice(0, 80)
    .map((i: any) => ({
      id: String(i.id), qty: Math.floor(Number(i.qty)),
      picks: Array.isArray(i.picks) ? i.picks.map((p: any) => String(p)) : [],
    }))
    .filter((i: any) => i.qty > 0)
  const covered = kind === 'guest' && await tableCovered(inv.id)
  if (!wanted.length && !covered) return fail('Choose a dish to go with your seat.')
  const perDish: Record<string, number> = {}
  wanted.forEach((w: any) => { perDish[w.id] = (perDish[w.id] || 0) + w.qty })
  if (Object.values(perDish).some(n => n > 5)) return fail('Maximum of 5 of any item.')

  const menu = await menuFor(ed.id)
  const merged = new Map<string, any>()
  for (const w of wanted) {
    const m: any = menu.find(x => x.id === w.id)
    if (!m) return fail('Part of your order is no longer on the menu. Refresh and try again.')
    const opts = Array.isArray(m.options) ? m.options : []
    if (opts.length) {
      const ok = w.picks.length === opts.length && opts.every((o: any, k: number) => (o.choices || []).includes(w.picks[k]))
      if (!ok) return fail(`Choose your ${opts.map((o: any) => o.label.toLowerCase()).join(' and ')} for ${m.name}.`)
    }
    const name = opts.length ? `${m.name} (${w.picks.join(', ')})` : m.name
    const key = `${m.id}|${name}`
    const line = merged.get(key) || { menu_item_id: m.id, name, qty: 0, unit_kobo: m.price_kobo, is_meal: m.is_meal !== false, is_drink: !!m.is_drink }
    line.qty += w.qty
    merged.set(key, line)
  }
  const all = [...merged.values()]
  if (!covered && !all.some(l => l.is_meal)) return fail('Everyone eats together, so add a dish to your order.')
  if (menu.some((m: any) => m.is_drink) && !all.some(l => l.is_drink)) return fail('Add a drink to your order.')
  const lines = all.map(({ is_meal, is_drink, ...l }) => l)
  const food = lines.reduce((s: number, l: any) => s + l.qty * l.unit_kobo, 0)
  const fee = cardFee(entry + food)
  const total = entry + food + fee

  const reference = `N2MY-${ed.slug.toUpperCase()}-${token(10).toUpperCase()}`
  const { data: reg, error } = await db.from('reg_registrations').insert({
    edition_id: ed.id, invite_id: inv.id, kind, name, phone, email,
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
        metadata: { kind, name, edition: ed.slug, cancel_action: `${site}/ix/${kind === 'guest' ? 'g/' + inv.guest_token : inv.token}` },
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
    .select('kind, name, total_kobo, entry_kobo, food_kobo, fee_kobo, invite:invite_id(token, guest_token), edition:edition_id(*), items:reg_order_items(name, qty, unit_kobo)')
    .eq('reference', reference).single()
  const r = reg as any
  const out: any = {
    status: result.status, kind: r.kind, firstName: firstName(r.name),
    edition: publicEdition(r.edition), items: r.items,
    entry_kobo: r.entry_kobo, food_kobo: r.food_kobo, fee_kobo: r.fee_kobo, total_kobo: r.total_kobo,
  }
  if (result.status === 'paid') {
    out.venue_label = r.edition.venue_label
    if (r.kind === 'alumni') out.guestToken = r.invite.guest_token
    out.backToken = r.kind === 'alumni' ? r.invite.token : null
  }
  return json(out)
}

Deno.serve(async req => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })
  if (req.method !== 'POST') return fail('Method not allowed', 405)
  try {
    const body = await req.json()
    if (body.action === 'lookup') return await lookup(body)
    if (body.action === 'start') return await start(body)
    if (body.action === 'status') return await status(body)
    return fail('Unknown action')
  } catch (e) {
    console.error(e)
    return fail('Something went wrong.', 500)
  }
})
