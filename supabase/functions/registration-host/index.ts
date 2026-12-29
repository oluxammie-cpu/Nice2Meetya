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

async function overview(ed: any, me: any = null, notice = '') {
  const { data: edInv } = await db.from('reg_invites').select('id').eq('edition_id', ed.id)
  const invIds = (edInv || []).map((i: any) => i.id)
  const [alumni, invites, regs, menu, passes] = await Promise.all([
    db.from('alumni').select('id, name, phone, note').order('name'),
    db.from('reg_invites').select('id, alumni_id, token, guest_token, revoked, sent_at, reminded_at, reminders').eq('edition_id', ed.id),
    db.from('reg_registrations')
      .select('id, invite_id, pass_id, kind, name, phone, email, about, entry_kobo, food_kobo, total_kobo, status, reference, paid_at, created_at, thanked_at, items:reg_order_items(name, qty, unit_kobo)')
      .eq('edition_id', ed.id).neq('status', 'cancelled').order('created_at'),
    db.from('reg_menu_items').select('*').eq('edition_id', ed.id).order('sort').order('name'),
    invIds.length ? db.from('reg_guest_passes').select('id, invite_id, name').in('invite_id', invIds).order('created_at') : Promise.resolve({ data: [] }),
  ])
  return json({
    me,
    notice,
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


// The Reunion's live room runs on the quarterly tools: one active event, guests with tables per Round,
// spies, prompts. Setting it up archives whatever event is live, then seats everyone who has paid.
const LIVE_NAME = 'The Reunion \u00b7 Live room'
const LIVE_GROUPS = ['The table']
const LIVE_MISSIONS = [
  { title: 'The New Thing', brief: 'Find someone who started something new in 2026 and get the whole story in under two minutes.' },
  { title: 'The Quiet Plan', brief: "Learn one person's plan for 2027 without telling them yours." },
  { title: 'The Soundtrack', brief: "Get someone you've never met to recommend a book, film or song that carried their year." },
  { title: 'The Matchmaker', brief: 'Introduce two people who should know each other, and walk away while they are still talking.' },
  { title: 'The Lift', brief: 'Find someone who had a tough 2026 and make them laugh.' },
  { title: 'The Best Call', brief: "Learn someone's best decision of the year. Let it come up; don't interrogate." },
  { title: 'The Origin Story', brief: 'Get a first-timer to tell you how they know the person who brought them.' },
  { title: 'The Veteran', brief: 'Find someone who has been to more editions than you, and ask what has changed.' },
]

async function setupLiveRoom(ed: any) {
  const { data: live } = await db.from('events').select('id, edition, group_names, guest_code').eq('active', true).maybeSingle()
  let room = live && live.edition === LIVE_NAME ? live : null
  if (!room) {
    if (live) {
      const { data: gs } = await db.from('guests').select('*').eq('event_id', live.id)
      const names = String(live.group_names || '').split(',').map((g: string) => g.trim())
      await db.from('event_archives').insert({
        edition: live.edition || 'Untitled', event_date: new Date().toISOString().split('T')[0],
        guest_count: (gs || []).length, group_names: live.group_names || '', guest_code: live.guest_code || '',
        guests_json: (gs || []).map((g: any) => ({ name: g.name, round1: names[g.round1_table - 1] || '', round2: names[g.round2_table - 1] || '', round3: names[g.round3_table - 1] || '', is_spy: g.is_spy })),
      })
      await db.from('events').update({ active: false }).eq('id', live.id)
    }
    const { data: made, error } = await db.from('events').insert({
      edition: LIVE_NAME, active: true, guest_code: 'REUNION26', host_code: token(16),
      current_phase: 0, current_round: 1, current_prompt: '', table_count: LIVE_GROUPS.length,
      group_names: LIVE_GROUPS.join(', '), spy_missions: JSON.stringify(LIVE_MISSIONS),
      menti_link: ed.live_links?.menti_vote || null, menti_presenter_link: ed.live_links?.menti_present || null,
      whatsapp_link: ed.live_links?.afterroom || null,
    }).select('id, edition, group_names, guest_code').single()
    if (error) return fail('Could not set up the live room: ' + error.message, 500)
    room = made
  }
  // Seat everyone who has paid and isn't in the room yet. Dinner (Round 1): each alumnus with their guests,
  // tables filled evenly. The Round (Round 2): every other person moves one table along.
  const n = String(room.group_names || '').split(',').filter((g: string) => g.trim()).length || LIVE_GROUPS.length
  const [{ data: regs }, { data: seated }] = await Promise.all([
    db.from('reg_registrations').select('id, invite_id, kind, name, created_at').eq('edition_id', ed.id).eq('status', 'paid').order('created_at'),
    db.from('guests').select('reg_id, round1_table').eq('event_id', room.id),
  ])
  const have = new Set((seated || []).map((g: any) => g.reg_id))
  const load = Array.from({ length: n }, (_, k) => (seated || []).filter((g: any) => g.round1_table === k + 1).length)
  const byInvite = new Map<string, any[]>()
  for (const r of regs || []) if (!have.has(r.id)) byInvite.set(r.invite_id, [...(byInvite.get(r.invite_id) || []), r])
  const rows: any[] = []
  for (const party of byInvite.values()) {
    party.sort((a, b) => (a.kind === 'alumni' ? -1 : 1) - (b.kind === 'alumni' ? -1 : 1))
    const t = load.indexOf(Math.min(...load)); load[t] += party.length
    party.forEach((r, k) => {
      const t2 = k % 2 ? ((t + 1) % n) + 1 : t + 1
      rows.push({ event_id: room.id, reg_id: r.id, name: r.name, round1_table: t + 1, round2_table: t2, round3_table: t2, round4_table: 1, round5_table: 1, round6_table: 1, is_spy: false })
    })
  }
  if (rows.length) {
    const { error } = await db.from('guests').insert(rows)
    if (error) return fail('Could not seat everyone: ' + error.message, 500)
  }
  return json({ room: { edition: room.edition, guest_code: room.guest_code, groups: room.group_names }, added: rows.length, seated: (seated || []).length + rows.length })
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

      // Nobody leaves without a way back: everyone who came as a guest joins the list for the next edition
      case 'add_guests_to_alumni': {
        const { data: regs } = await db.from('reg_registrations').select('name, phone')
          .eq('edition_id', ed.id).eq('status', 'paid').neq('kind', 'alumni')
        const rows = (regs || []).filter((r: any) => r.name && r.phone).map((r: any) => ({ name: String(r.name).trim(), phone: r.phone }))
        const { data: have } = await db.from('alumni').select('phone').in('phone', rows.map(r => r.phone).length ? rows.map(r => r.phone) : ['-'])
        const known = new Set((have || []).map((a: any) => a.phone))
        const fresh = rows.filter(r => !known.has(r.phone))
        if (fresh.length) {
          const { error } = await db.from('alumni').upsert(fresh, { onConflict: 'phone', ignoreDuplicates: true })
          if (error) return fail(error.message, 500)
        }
        return await overview(ed, me, fresh.length
          ? `${fresh.length} ${fresh.length === 1 ? 'guest is' : 'guests are'} now on the list for the next edition.`
          : 'Everyone who came as a guest is already on the list.')
      }

      // Proves the email set-up works without spending anyone's commitment link
      case 'test_email': {
        const { html, text } = emailLayout([
          `Hi ${firstName(me.name) || 'there'},`,
          'This is a test from the host page. If it reached you, the commitment emails after the Reunion will reach your guests too.',
        ], { label: 'Open the site', url: site() })
        try { await sendEmail(me.email, 'Test email from Nice2Meetya!', html, text) }
        catch (e) { return await overview(ed, me, 'The test email did not go: ' + (e as Error).message) }
        return await overview(ed, me, `Test email sent to ${me.email}. If it isn't in your inbox in a few minutes, check spam.`)
      }

      // The host opened a thank-you on WhatsApp for this person
      case 'mark_thanked': {
        await db.from('reg_registrations').update({ thanked_at: new Date().toISOString() }).eq('id', body.registration_id).eq('edition_id', ed.id)
        return await overview(ed, me)
      }

      case 'setup_live_room':
        return await setupLiveRoom(ed)

      // Links for the night: kept on the Reunion, and copied into the live room so phones get them too
      case 'save_live_links': {
        const clean = (v: any) => { const t = String(v || '').trim(); return /^https?:\/\//i.test(t) ? t.slice(0, 500) : '' }
        const l = body.links || {}
        const links = { menti_vote: clean(l.menti_vote), menti_present: clean(l.menti_present), playlist: clean(l.playlist), afterroom: clean(l.afterroom) }
        await db.from('reg_editions').update({ live_links: links }).eq('id', ed.id)
        await db.from('events').update({ menti_link: links.menti_vote || null, menti_presenter_link: links.menti_present || null, whatsapp_link: links.afterroom || null })
          .eq('active', true).eq('edition', LIVE_NAME)
        return await overview(await edition(ed.slug), me)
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
