// Host-only: the list of people and the messages sent to them.
// The signed-in host's organiser decides which rows they can see or change.
import { cors, json, fail, db, normPhone, firstName, validEmail, sendEmail } from '../_shared/common.ts'
import { hostFrom } from '../_shared/host.ts'

const SITE = 'https://maisondeslesnobles.com'
const STATUS = ['waitlist', 'invited', 'attended']
const AREAS = ['', 'Mainland', 'Island', 'Outside Lagos']
const text = (v: unknown, max = 300) => String(v ?? '').trim().slice(0, max)

type Me = NonNullable<Awaited<ReturnType<typeof hostFrom>>>

function must<T>(r: { data: T; error: { message: string; code?: string } | null }) {
  if (r.error) throw Object.assign(new Error(r.error.message), { code: r.error.code })
  return r.data
}

async function overview(me: Me, extra = {}) {
  const [people, messages, sends, org, hosts] = await Promise.all([
    db.from('people').select('*').eq('organiser_id', me.org).order('name'),
    db.from('messages').select('id, title, body, updated_at').eq('organiser_id', me.org).order('updated_at', { ascending: false }),
    db.from('message_sends').select('id, person_id, title, body, channel, sent_at').eq('organiser_id', me.org).order('sent_at', { ascending: false }).limit(1000),
    db.from('organisers').select('history').eq('id', me.org).single(),
    db.from('hosts').select('email').eq('organiser_id', me.org),
  ])
  const emails = (must(hosts) as any[]).map(x => x.email.toLowerCase())
  return json({ me: { name: me.name }, history: (must(org) as any).history, host_ids: (must(people) as any[]).filter(p => emails.includes(p.email)).map(p => p.id), people: must(people), messages: must(messages), sends: must(sends), ...extra })
}

const escape = (t: string) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
const asEmail = (body: string) => `<div style="background:#0a0a0a;padding:32px 20px;font-family:Helvetica,Arial,sans-serif"><div style="max-width:480px;margin:0 auto">
<p style="margin:0 0 28px;font-size:22px;letter-spacing:2px;font-weight:bold;color:#fff">NICE2<span style="color:#c9a84c">MEETYA!</span></p>
${body.split(/\n{2,}/).map(p => `<p style="margin:0 0 16px;font-size:15px;line-height:1.6;color:#e8e4dc">${escape(p).replace(/\n/g, '<br>')}</p>`).join('')}</div></div>`

Deno.serve(async req => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })
  try {
    const me = await hostFrom(req)
    if (!me) return fail('Not authorised.', 401)
    const b = await req.json()

    switch (b.action) {
      case 'overview':
        return await overview(me)

      case 'add_people': {
        const status = STATUS.includes(b.status) ? b.status : 'waitlist'
        const rows = (Array.isArray(b.rows) ? b.rows : []).slice(0, 2000).map((r: any) => ({ name: text(r.name, 120), phone: normPhone(r.phone) }))
        const good = rows.filter((r: any) => r.name && r.phone)
        const unique = [...new Map(good.map((r: any) => [r.phone, { ...r, status, organiser_id: me.org }])).values()]
        // Someone already on the list keeps everything we know about them
        const added = unique.length
          ? must(await db.from('people').upsert(unique, { onConflict: 'organiser_id,phone', ignoreDuplicates: true }).select('id')) as any[] : []
        return await overview(me, { result: { added: added.length, already: unique.length - added.length, skipped: rows.length - good.length } })
      }

      case 'save_person': {
        const p = b.person || {}, phone = normPhone(p.phone), email = text(p.email, 200).toLowerCase()
        if (!text(p.name)) return fail('Add their name.')
        if (!phone) return fail("That phone number doesn't look right.")
        if (email && !validEmail(email)) return fail("That email doesn't look right.")
        const row = {
          name: text(p.name, 120), phone, email, work: text(p.work), help: text(p.help), meet: text(p.meet),
          came_through: text(p.came_through, 120), note: text(p.note, 2000), no_invites: !!p.no_invites,
          status: STATUS.includes(p.status) ? p.status : 'waitlist', area: AREAS.includes(p.area) ? p.area : '',
        }
        const { error } = await db.from('people').update(row).eq('id', p.id).eq('organiser_id', me.org)
        if (error?.code === '23505') return fail('Someone else on your list has that number.')
        if (error) throw error
        return await overview(me)
      }

      // Who came to one past evening; the list given is the whole list, so unticking someone takes it off
      case 'mark_came': {
        const label = text(b.label, 60), date = String(b.date || ''), ids = new Set(Array.isArray(b.ids) ? b.ids : [])
        if (!label || !/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(Date.parse(date))) return fail('Say which evening, and when it was.')
        const all = must(await db.from('people').select('id, status, attended').eq('organiser_id', me.org)) as any[]
        const same = (a: any) => a.label === label && a.date === date
        const change = all.filter(p => ids.has(p.id) !== (p.attended || []).some(same))
        for (let i = 0; i < change.length; i += 10) await Promise.all(change.slice(i, i + 10).map(async p => {
          const rest = (p.attended || []).filter((a: any) => !same(a))
          must(await db.from('people').update(ids.has(p.id) ? { status: 'attended', attended: [...rest, { label, date }] } : { attended: rest }).eq('id', p.id).eq('organiser_id', me.org))
        }))
        return await overview(me)
      }

      case 'remove_person': {
        const gone = await db.from('people').delete().eq('id', b.id).eq('organiser_id', me.org)
        if (gone.error?.code === '23503') return fail("They have a booking or a payment on record, so they can't be removed.")
        must(gone)
        return await overview(me)
      }

      case 'save_message': {
        const row = { title: text(b.title, 80), body: text(b.body, 4000), updated_at: new Date().toISOString() }
        if (!row.title || !row.body) return fail('A saved message needs a name and some words.')
        if (b.id) must(await db.from('messages').update(row).eq('id', b.id).eq('organiser_id', me.org))
        else must(await db.from('messages').insert({ ...row, organiser_id: me.org }))
        return await overview(me)
      }

      case 'remove_message':
        must(await db.from('messages').delete().eq('id', b.id).eq('organiser_id', me.org))
        return await overview(me)

      // The host opened WhatsApp for this person with the message written
      case 'log_whatsapp': {
        const own = must(await db.from('people').select('id').eq('id', b.person_id).eq('organiser_id', me.org).maybeSingle())
        if (!own) return fail('Person not found.', 404)
        must(await db.from('message_sends').insert({ organiser_id: me.org, person_id: b.person_id, title: text(b.title, 80), body: text(b.body, 4000), channel: 'whatsapp', sent_by: me.name }))
        must(await db.from('people').update({ asked_at: null }).eq('id', b.person_id).eq('organiser_id', me.org))
        return await overview(me)
      }

      // A small batch at a time, so a long list never runs out of time half way
      case 'send_email': {
        const subject = text(b.subject, 150), body = text(b.body, 4000)
        const ids = (Array.isArray(b.person_ids) ? b.person_ids : []).slice(0, 20)
        if (!subject || !body) return fail('An email needs a subject and some words.')
        const people = must(await db.from('people').select('id, name, email, token').eq('organiser_id', me.org).eq('no_invites', false).neq('email', '').in('id', ids)) as any[]
        const sent: string[] = [], failed: string[] = []
        for (const p of people) {
          const words = body.split('{first name}').join(firstName(p.name)).split('{their link}').join(`${SITE}/me/${p.token}`)
          try {
            if (!me.practice) await sendEmail(p.email, subject.split('{first name}').join(firstName(p.name)), asEmail(words), words, me.name)
            sent.push(p.id)
            await db.from('message_sends').insert({ organiser_id: me.org, person_id: p.id, title: subject, body: words, channel: 'email', sent_by: me.name })
          } catch (e) { console.error('email', p.id, (e as Error).message); failed.push(p.id) }
          if (!me.practice) await new Promise(r => setTimeout(r, 550)) // stay under the email service's limit
        }
        return json({ sent, failed })
      }

      default:
        return fail('Unknown action')
    }
  } catch (e) {
    console.error(e)
    return fail('Something went wrong. Try again.', 500)
  }
})
