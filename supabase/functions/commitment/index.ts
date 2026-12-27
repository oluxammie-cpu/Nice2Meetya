// Public API for a person's own commitment page. The words arrive already locked by their browser;
// this function stores and returns scrambled text only. Actions: get · write · checkin · claim
import { cors, json, fail, db, normPhone, token, firstName } from '../_shared/common.ts'

const b64 = (s: unknown, max: number) => typeof s === 'string' && s.length > 0 && s.length <= max && /^[A-Za-z0-9_\-+/=]+$/.test(s)

async function byToken(tok: string) {
  const { data } = await db.from('commitments')
    .select('id, first_name, ciphertext, iv, written_at').eq('token', String(tok || '')).maybeSingle()
  return data
}

async function openRound() {
  const { data } = await db.from('checkin_rounds').select('id, label, sent_at').order('sent_at', { ascending: false }).limit(1).maybeSingle()
  return data
}

Deno.serve(async req => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })
  if (req.method !== 'POST') return fail('Method not allowed', 405)
  try {
    const body = await req.json()

    // From the live room: the person found their name with tonight's code; their phone number proves it's them
    if (body.action === 'claim') {
      const { data: g } = await db.from('guests')
        .select('id, reg_id, event:event_id(active, guest_code)').eq('id', String(body.guest_id || '')).maybeSingle()
      const ev = (g as any)?.event
      if (!g || !g.reg_id || !ev?.active || String(ev.guest_code).toUpperCase() !== String(body.code || '').trim().toUpperCase())
        return fail('We could not find you in tonight\'s room.', 404)
      const { data: reg } = await db.from('reg_registrations').select('id, edition_id, name, email, phone').eq('id', g.reg_id).maybeSingle()
      if (!reg || normPhone(body.phone) !== reg.phone) return fail('That number doesn\'t match the one you registered with.')
      const { data: have } = await db.from('commitments').select('token').eq('registration_id', reg.id).maybeSingle()
      if (have) return json({ token: have.token })
      const t = token(24)
      const { error } = await db.from('commitments').insert({ registration_id: reg.id, edition_id: reg.edition_id, token: t, email: reg.email, first_name: firstName(reg.name) })
      if (error) return fail('Could not open your page. Try again.', 500)
      return json({ token: t })
    }

    const c = await byToken(body.token)
    if (!c) return fail('This link is not valid.', 404)

    if (body.action === 'get') {
      const round = c.written_at ? await openRound() : null
      const { data: checks } = await db.from('commitment_checkins')
        .select('score, note_cipher, note_iv, created_at, round:round_id(id, label)')
        .eq('commitment_id', c.id).order('created_at')
      const answered = round && (checks || []).some((k: any) => k.round?.id === round.id)
      return json({
        firstName: c.first_name, written: !!c.written_at,
        ciphertext: c.ciphertext, iv: c.iv,
        round: round && !answered ? { id: round.id, label: round.label } : null,
        checkins: (checks || []).map((k: any) => ({ label: k.round?.label, score: k.score, note_cipher: k.note_cipher, note_iv: k.note_iv, at: k.created_at })),
      })
    }

    if (body.action === 'write') {
      if (c.written_at) return fail('Your commitment is already locked in.')
      if (!b64(body.ciphertext, 8000) || !b64(body.iv, 64)) return fail('Something went wrong locking it. Try again.')
      await db.from('commitments').update({ ciphertext: body.ciphertext, iv: body.iv, written_at: new Date().toISOString() }).eq('id', c.id)
      return json({ ok: true })
    }

    if (body.action === 'checkin') {
      if (!c.written_at) return fail('Write your commitment first.')
      const round = await openRound()
      if (!round || round.id !== body.round_id) return fail('This check-in has closed.')
      const score = Math.floor(Number(body.score))
      if (!(score >= 1 && score <= 5)) return fail('Pick a number from 1 to 5.')
      const hasNote = body.note_cipher != null
      if (hasNote && (!b64(body.note_cipher, 4000) || !b64(body.note_iv, 64))) return fail('Something went wrong locking your note.')
      const { error } = await db.from('commitment_checkins').insert({
        commitment_id: c.id, round_id: round.id, score,
        note_cipher: hasNote ? body.note_cipher : null, note_iv: hasNote ? body.note_iv : null,
      })
      if (error) return fail('You have already checked in this quarter.')
      return json({ ok: true })
    }

    return fail('Unknown action')
  } catch (e) {
    console.error(e)
    return fail('Something went wrong.', 500)
  }
})
