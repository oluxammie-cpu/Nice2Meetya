// Host-only API. Requires a signed-in Supabase user whose email is in HOST_EMAILS.
import { createClient } from 'npm:@supabase/supabase-js@2'
import { cors, json, fail, db, normPhone, token, firstName, sendEmail, emailLayout } from '../_shared/common.ts'

async function hostFrom(req: Request) {
  const jwt = (req.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '')
  if (!jwt) return null
  const client = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_ANON_KEY')!)
  const { data } = await client.auth.getUser(jwt)
  const email = data.user?.email?.toLowerCase()
  if (!email) return null
  // Hosts live in the locked `hosts` table; HOST_EMAILS stays as a fallback
  const { data: row } = await db.from('hosts').select('name').eq('email', email).maybeSingle()
  if (row) return { email, name: row.name }
  const allowed = (Deno.env.get('HOST_EMAILS') || '').toLowerCase().split(',').map(s => s.trim()).filter(Boolean)
  return allowed.includes(email) ? { email, name: 'Sam' } : null
}

async function edition(slug = 'ix') {
  const { data } = await db.from('reg_editions').select('*').eq('slug', slug).maybeSingle()
  return data
}

async function overview(ed: any, me: any = null) {
  const { data: edInv } = await db.from('reg_invites').select('id').eq('edition_id', ed.id)
  const invIds = (edInv || []).map((i: any) => i.id)
  const [alumni, invites, regs, menu, passes] = await Promise.all([
    db.from('alumni').select('id, name, phone, note').order('name'),
    db.from('reg_invites').select('id, alumni_id, token, guest_token, revoked, sent_at, reminded_at, reminders').eq('edition_id', ed.id),
    db.from('reg_registrations')
      .select('id, invite_id, pass_id, kind, name, phone, email, about, entry_kobo, food_kobo, total_kobo, status, reference, paid_at, created_at, items:reg_order_items(name, qty, unit_kobo)')
      .eq('edition_id', ed.id).neq('status', 'cancelled').order('created_at'),
    db.from('reg_menu_items').select('*').eq('edition_id', ed.id).order('sort').order('name'),
    invIds.length ? db.from('reg_guest_passes').select('id, invite_id, name').in('invite_id', invIds).order('created_at') : Promise.resolve({ data: [] }),
  ])
  return json({
    me,
    edition: ed,
    alumni: alumni.data || [],
    invites: invites.data || [],
    registrations: regs.data || [],
    menu: menu.data || [],
    passes: ((passes as any).data || []).map((p: any) => ({ id: p.id, invite_id: p.invite_id, name: p.name })),
  })
}


const site = () => Deno.env.get('SITE_URL') || 'https://maisondeslesnobles.com'

// Make sure every paid seat of this edition has a commitment row (a private link, nothing written yet)
async function prepareCommitments(ed: any) {
  const { data: regs } = await db.from('reg_registrations')
    .select('id, name, email').eq('edition_id', ed.id).eq('status', 'paid')
  const { data: have } = await db.from('commitments').select('registration_id').eq('edition_id', ed.id)
  const got = new Set((have || []).map((h: any) => h.registration_id))
  const fresh = (regs || []).filter((r: any) => !got.has(r.id)).map((r: any) => ({
    registration_id: r.id, edition_id: ed.id, token: token(24), email: r.email, first_name: firstName(r.name),
  }))
  if (fresh.length) await db.from('commitments').insert(fresh)
}

async function commitmentStats(ed: any) {
  const { count: seats } = await db.from('reg_registrations').select('id', { count: 'exact', head: true }).eq('edition_id', ed.id).eq('status', 'paid')
  const { data: rows } = await db.from('commitments')
    .select('id, token, first_name, written_at, invited_at, reg:registration_id(name, phone)').eq('edition_id', ed.id)
  const all = rows || []
  // Names only, never words: who has not written yet, for a WhatsApp nudge
  const pending = all.filter((r: any) => !r.written_at && r.invited_at)
    .map((r: any) => ({ name: r.reg?.name || r.first_name, phone: r.reg?.phone || '', token: r.token }))
  const { data: round } = await db.from('checkin_rounds').select('id, label, sent_at').order('sent_at', { ascending: false }).limit(1).maybeSingle()
  let latest = null
  if (round) {
    const { data: ks } = await db.from('commitment_checkins').select('score').eq('round_id', round.id)
    const scores = (ks || []).map((k: any) => k.score)
    latest = { label: round.label, sent_at: round.sent_at, checked: scores.length,
               average: scores.length ? Math.round(scores.reduce((a: number, b: number) => a + b, 0) / scores.length * 10) / 10 : null }
  }
  return { seats: seats || 0, invited: all.filter((r: any) => r.invited_at).length, written: all.filter((r: any) => r.written_at).length, pending, latest }
}

async function sendInvites(ed: any) {
  await prepareCommitments(ed)
  const { data: rows } = await db.from('commitments').select('id, token, email, first_name')
    .eq('edition_id', ed.id).is('written_at', null).is('invited_at', null)
  let sent = 0, failed = 0
  for (const c of rows || []) {
    const { html, text } = emailLayout([
      `Hi ${c.first_name},`,
      'Thank you for last night.',
      "Before the year runs off with it, write down the commitment you made for 2027. It takes two minutes. It's locked on your phone before it's saved, so only you can read it. Not me, not anyone.",
    ], { label: 'Write it down', url: `${site()}/c/${c.token}` })
    try { await sendEmail(c.email, 'What you committed to last night', html, text); sent++
          await db.from('commitments').update({ invited_at: new Date().toISOString() }).eq('id', c.id) }
    catch (e) { console.error('invite email', c.email, (e as Error).message); failed++ }
  }
  return { sent, failed }
}

async function sendCheckins(label: string) {
  const name = String(label || '').trim().slice(0, 60) || 'This quarter'
  const { data: round } = await db.from('checkin_rounds').insert({ label: name }).select('id').single()
  const { data: rows } = await db.from('commitments').select('token, email, first_name').not('written_at', 'is', null)
  let sent = 0, failed = 0
  for (const c of rows || []) {
    const { html, text } = emailLayout([
      `Hi ${c.first_name},`,
      `${name} is here, which means another quarter of 2027 has gone.`,
      "Open your commitment and tell us how it's going. One tap is enough. If this phone doesn't open it, use the private link you sent yourself on WhatsApp.",
    ], { label: 'Open my commitment', url: `${site()}/c/${c.token}` })
    try { await sendEmail(c.email, `${name}: how's your 2027 commitment going?`, html, text); sent++ }
    catch (e) { console.error('checkin email', c.email, (e as Error).message); failed++ }
  }
  return { round: round?.id, sent, failed }
}

Deno.serve(async req => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })
  try {
    const me = await hostFrom(req)
    if (!me) return fail('Not authorised.', 401)
    const body = await req.json()
    const ed = await edition(body.slug)
    if (!ed) return fail('Edition not found.', 404)

    switch (body.action) {
      // Light check for the /host front door: who is signed in, and which Reunion is set up
      case 'whoami':
        return json({ me, edition: { slug: ed.slug, title: ed.title, theme: ed.theme, date_label: ed.date_label } })

      case 'overview':
        return await overview(ed, me)

      case 'import_alumni': {
        const rows = (body.rows || []).map((r: any) => ({ name: String(r.name || '').trim(), phone: normPhone(r.phone) }))
        const good = rows.filter((r: any) => r.name && r.phone)
        const bad = rows.length - good.length
        // de-duplicate within the paste
        const unique = Object.values(Object.fromEntries(good.map((r: any) => [r.phone, r])))
        if (unique.length) {
          const { error } = await db.from('alumni').upsert(unique, { onConflict: 'phone' })
          if (error) return fail(error.message, 500)
        }
        return json({ imported: unique.length, skipped: bad })
      }

      case 'invite': {
        for (const alumni_id of body.alumni_ids || []) {
          const { data: existing } = await db.from('reg_invites').select('id')
            .eq('edition_id', ed.id).eq('alumni_id', alumni_id).maybeSingle()
          if (existing) await db.from('reg_invites').update({ revoked: false }).eq('id', existing.id)
          else await db.from('reg_invites').insert({ edition_id: ed.id, alumni_id, token: token(10), guest_token: token(10) })
        }
        return await overview(ed, me)
      }

      case 'remove_alumni': {
        // Off the list entirely. Refused once they hold a paid seat: refund in Paystack first.
        const { data: invs } = await db.from('reg_invites').select('id').eq('alumni_id', body.alumni_id)
        const ids = (invs || []).map((i: any) => i.id)
        if (ids.length) {
          const { count } = await db.from('reg_registrations').select('id', { count: 'exact', head: true })
            .in('invite_id', ids).eq('status', 'paid')
          if (count) return fail('They have paid, so they cannot be removed here. Refund them in Paystack, then ask Claude.')
        }
        const { error } = await db.from('alumni').delete().eq('id', body.alumni_id)
        if (error) return fail(error.message, 500)
        return await overview(ed, me)
      }

      // The host tapped WhatsApp on a row: note the first send, or count a reminder
      case 'mark_contact': {
        const { data: inv } = await db.from('reg_invites').select('id, sent_at, reminders').eq('id', body.invite_id).eq('edition_id', ed.id).maybeSingle()
        if (!inv) return fail('Invite not found.', 404)
        const now = new Date().toISOString()
        const patch = body.kind === 'reminded' && inv.sent_at
          ? { reminded_at: now, reminders: (inv.reminders || 0) + 1 }
          : { sent_at: inv.sent_at || now }
        await db.from('reg_invites').update(patch).eq('id', inv.id)
        return await overview(ed, me)
      }

      case 'revoke':
        await db.from('reg_invites').update({ revoked: true }).eq('id', body.invite_id).eq('edition_id', ed.id)
        return await overview(ed, me)

      case 'save_edition': {
        const allowed = ['title', 'theme', 'line', 'date_label', 'venue_label', 'guest_fee_kobo', 'guests_per_alumnus', 'is_open', 'orders_close_at', 'max_seats']
        const patch = Object.fromEntries(Object.entries(body.patch || {}).filter(([k]) => allowed.includes(k)))
        await db.from('reg_editions').update(patch).eq('id', ed.id)
        return await overview(await edition(ed.slug), me)
      }

      case 'save_menu_item': {
        const it = body.item || {}
        const row = {
          edition_id: ed.id, category: String(it.category || 'Mains'), name: String(it.name || '').trim(),
          description: String(it.description || ''), price_kobo: Math.max(0, Math.round(Number(it.price_kobo) || 0)),
          active: it.active !== false, sort: Number(it.sort) || 0,
          // drinks and desserts don't count as the dish every guest must order
          is_meal: !/drink|dessert/i.test(String(it.category || '')),
          is_drink: /drink/i.test(String(it.category || '')),
        }
        if (!row.name) return fail('Name the dish.')
        if (it.id) await db.from('reg_menu_items').update(row).eq('id', it.id).eq('edition_id', ed.id)
        else await db.from('reg_menu_items').insert(row)
        return await overview(ed, me)
      }

      case 'remove_menu_item': {
        // keep history if anyone has ordered it — just hide it
        const { count } = await db.from('reg_order_items').select('id', { count: 'exact', head: true }).eq('menu_item_id', body.id)
        if (count) await db.from('reg_menu_items').update({ active: false }).eq('id', body.id)
        else await db.from('reg_menu_items').delete().eq('id', body.id)
        return await overview(ed, me)
      }

      case 'commitment_stats':
        return json(await commitmentStats(ed))

      case 'commitments_invite': {
        const r = await sendInvites(ed)
        return json({ ...r, stats: await commitmentStats(ed) })
      }

      case 'checkin_send': {
        const r = await sendCheckins(body.label)
        return json({ ...r, stats: await commitmentStats(ed) })
      }

      default:
        return fail('Unknown action')
    }
  } catch (e) {
    console.error(e)
    return fail('Something went wrong.', 500)
  }
})
