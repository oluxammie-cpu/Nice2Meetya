import { useEffect, useMemo, useState } from 'react'
import Tonight from './Tonight'
import { supabase } from '../lib/supabase.js'
import { host, MOCK, naira, alumniLink, waLink } from './api.js'
import s from './Host.module.css'

const deadline = ed => ed.orders_close_at
  ? new Date(ed.orders_close_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', timeZone: 'Africa/Lagos' }) : ''
const shortDate = iso => new Date(iso).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'Africa/Lagos' })
const reminderText = (first, ed, link, from = 'Sam') =>
  `Hi ${first},\n\nTrust you're doing great! Just a gentle nudge on the Reunion - ${ed.date_label} - I'd really love to have you in the room as we close out the year. ` +
  `Your seat is confirmed once you register and pre-order your food and drink; we close on ${deadline(ed) === '25 December' ? 'Christmas Day' : deadline(ed) || 'the deadline'}.\n\n` +
  `Your seat: ${link}\n\n${from}`
const inviteText = (first, ed, link, from = 'Sam') =>
  `Hi ${first}, it's ${from} from Nice2Meetya!\n\n` +
  `We're ending the year with a handful of people we're glad we met. You're one of them, which is why this invitation is personal.\n\n` +
  `*${ed.date_label}.* Your seat is on us; you just pre-order your food and drink.\n\n` +
  `Bring two people you're sure will add to the conversation and the fun. They pay ${'\u20a6'}${(ed.guest_fee_kobo / 100).toLocaleString('en-NG')} to get in, and pay for their own food and drink separately. ` +
  `If you'd like to cover their meal or drinks, you can do that when you register; we recommend the sharing platter.\n\n` +
  `Please confirm by ${deadline(ed) === '25 December' ? 'Christmas Day' : deadline(ed) || 'the deadline'}. A small card fee is added at checkout.\n\n` +
  `Your seat: ${link}`

const first = n => String(n || '').trim().split(/\s+/)[0]
const prettyPhone = p => p?.startsWith('234') ? '0' + p.slice(3) : p

/* ─────────── Login ─────────── */
// Passwordless: Supabase emails a one-time sign-in link back to this page.
// Only addresses listed in HOST_EMAILS can see any data once signed in.
export function Login({ redirect = '/host/ix' }) {
  const [email, setEmail] = useState('')
  const [sent, setSent] = useState(false)
  const [err, setErr] = useState('')
  async function go(e) {
    e.preventDefault(); setErr('')
    const { error } = await supabase.auth.signInWithOtp({
      email: email.trim(),
      options: { emailRedirectTo: `${window.location.origin}${redirect}` },
    })
    error ? setErr('Could not send the link. Try again shortly.') : setSent(true)
  }
  return (
    <form className={s.login} onSubmit={go}>
      <p className={s.brand}>NICE2<span>MEETYA!</span></p>
      <p className={s.sub}>Host</p>
      {sent
        ? <p className={s.note}>Check {email} for your sign-in link.</p>
        : <>
            <input className="input" type="email" placeholder="Email" value={email} onChange={e => setEmail(e.target.value)} />
            <button className="btn btn-gold">Email me a sign-in link</button>
          </>}
      {err && <p className={s.err}>{err}</p>}
    </form>
  )
}

/* ─────────── Reading a list of people (CSV file, or pasted from Excel/Sheets/WhatsApp) ─────────── */
function splitRows(text) {
  const lines = text.replace(/\r\n?/g, '\n').split('\n').filter(l => l.trim())
  return lines.map(line => {
    // each line picks its own separator, so a hand-typed list can mix commas, semicolons and tabs
    const delim = ['\t', ';', ','].reduce((a, d) => (line.split(d).length > line.split(a).length ? d : a), ',')
    const out = []; let cur = ''; let q = false
    for (let i = 0; i < line.length; i++) {
      const c = line[i]
      if (q) { if (c === '"' && line[i + 1] === '"') { cur += '"'; i++ } else if (c === '"') q = false; else cur += c }
      else if (c === '"') q = true
      else if (c === delim) { out.push(cur.trim()); cur = '' }
      else cur += c
    }
    out.push(cur.trim())
    return out
  })
}
const looksLikePhone = v => /^[+\d][\d\s().-]{8,}$/.test(String(v || '').trim())
// Hand-typed lists: "Name. 0803…", "Name 0803…", "Name - 0803…", or the name on one line and the number on the next
const PHONE_AT_END = /^(.*?)[\s.,:;|–—-]*(\+?\d[\d\s()-]{8,})\s*$/
function tidy(people) {
  const out = []
  for (const p of people) {
    const prev = out[out.length - 1]
    if (p.phone && !String(p.name).trim() && prev && !prev.phone) { prev.phone = p.phone; continue }
    if (!p.phone) {
      const m = String(p.name).match(PHONE_AT_END)
      if (m && m[1].trim()) { out.push({ name: m[1].trim(), phone: m[2].trim() }); continue }
      if (m && !m[1].trim()) { // a number on its own line belongs to the name on the line before
        if (prev && !prev.phone) { prev.phone = m[2].trim(); continue }
      }
    }
    out.push({ ...p })
  }
  return out
}

export function readPeople(text) {
  const rows = splitRows(text)
  if (!rows.length) return { people: [], scientific: 0 }
  const head = rows[0].map(h => h.toLowerCase())
  const hasHeader = head.some(h => /name|phone|number|mobile|whatsapp|tel/.test(h)) && !rows[0].some(looksLikePhone)
  const find = re => head.findIndex(h => re.test(h))
  let nameCol = -1, firstCol = -1, lastCol = -1, phoneCol = -1
  if (hasHeader) {
    // Several phone-ish columns (Google Contacts has "Phone 1 - Type" and "Phone 1 - Value"): take the one holding numbers
    const cands = head.map((h, i) => (/phone|mobile|whatsapp|number|tel/.test(h) ? i : -1)).filter(i => i >= 0)
    phoneCol = cands.find(i => rows.slice(1, 6).some(r => looksLikePhone(r[i]))) ?? cands[0] ?? -1
    firstCol = find(/^first|given/)
    lastCol = find(/^last|surname|family/)
    nameCol = find(/^(full )?name$|^full ?name|^name/)
  }
  let scientific = 0
  const people = (hasHeader ? rows.slice(1) : rows).map(r => {
    const pc = phoneCol >= 0 ? phoneCol : r.findIndex(looksLikePhone)
    let phone = pc >= 0 ? r[pc] || '' : ''
    if (/e\+/i.test(phone)) { scientific++; phone = '' }
    let name = nameCol >= 0 ? r[nameCol]
      : firstCol >= 0 ? [r[firstCol], lastCol >= 0 ? r[lastCol] : ''].join(' ')
      : r.find((v, i) => i !== pc && v && !looksLikePhone(v))
    return { name: String(name || '').replace(/\s+/g, ' ').trim(), phone }
  }).filter(p => p.name || p.phone)
  return { people: tidy(people), scientific }
}

// Contact cards (.vcf) exported from an iPhone, Android or Google Contacts
export function readVcf(text) {
  const lines = text.replace(/\r\n?/g, '\n').replace(/\n[ \t]/g, '').split('\n') // unfold wrapped lines
  const un = v => v.replace(/\\([,;\\])/g, '$1').replace(/\\n/gi, ' ').trim()
  const people = []
  let cur = null
  for (const line of lines) {
    const i = line.indexOf(':'); if (i < 0) continue
    const key = line.slice(0, i).toUpperCase(), val = line.slice(i + 1)
    const prop = key.split(';')[0].replace(/^ITEM\d+\./, '')
    if (prop === 'BEGIN') cur = { fn: '', n: '', tels: [] }
    else if (!cur) continue
    else if (prop === 'FN') cur.fn = un(val)
    else if (prop === 'N') { const [last = '', first = ''] = val.split(';').map(un); cur.n = [first, last].filter(Boolean).join(' ') }
    else if (prop === 'TEL') cur.tels.push({ v: un(val).replace(/^tel:/i, ''), cell: /CELL|MOBILE|IPHONE|WHATSAPP/.test(key) })
    else if (prop === 'END') {
      const tel = (cur.tels.find(t => t.cell) || cur.tels[0])?.v || ''
      const name = (cur.fn || cur.n).replace(/\s+/g, ' ').trim()
      if (tel) people.push({ name, phone: tel })
      cur = null
    }
  }
  return { people, scientific: 0 }
}
export const canPickContacts = typeof navigator !== 'undefined' && 'contacts' in navigator && typeof window !== 'undefined' && 'ContactsManager' in window

/* ─────────── Invites ─────────── */
function Invites({ data, act }) {
  const [q, setQ] = useState('')
  const [adding, setAdding] = useState(false)
  const [paste, setPaste] = useState('')
  const [note, setNote] = useState('')
  const [copied, setCopied] = useState('')

  const rows = useMemo(() => data.alumni
    .filter(a => !q || (a.name + a.phone).toLowerCase().includes(q.toLowerCase()))
    .map(a => {
      const inv = data.invites.find(i => i.alumni_id === a.id && !i.revoked)
      const paid = inv && data.registrations.some(r => r.invite_id === inv.id && r.kind === 'alumni' && r.status === 'paid')
      return { a, inv, paid }
    })
    .sort((x, y) => (!!y.inv - !!x.inv) || x.a.name.localeCompare(y.a.name)), [data, q])

  const invitedCount = data.invites.filter(i => !i.revoked).length
  const from = first(data.me?.name) || 'Sam'
  const lastReach = inv => inv.reminded_at || inv.sent_at
  // Sent an invite, not yet confirmed: the people to follow up, longest-waiting first
  const toChase = useMemo(() => data.alumni.map(a => {
    const inv = data.invites.find(i => i.alumni_id === a.id && !i.revoked)
    const paid = inv && data.registrations.some(r => r.invite_id === inv.id && r.kind === 'alumni' && r.status === 'paid')
    return { a, inv, paid }
  }).filter(x => x.inv?.sent_at && !x.paid)
    .sort((x, y) => new Date(lastReach(x.inv)) - new Date(lastReach(y.inv))), [data])
  // The queue is fixed when you start, so reminding someone (which moves them to the back) never skips the next person
  const [queue, setQueue] = useState(null) // invite ids, in order
  const [chasing, setChasing] = useState(null) // position in that queue
  const current = (() => {
    if (chasing === null || !queue) return null
    const inv = data.invites.find(i => i.id === queue[chasing])
    const a = inv && data.alumni.find(x => x.id === inv.alumni_id)
    return inv && a ? { a, inv } : null
  })()
  const next = () => setChasing(i => (i + 1 < queue.length ? i + 1 : null))

  const [file, setFile] = useState(null) // { name, people, scientific }

  async function addPeople(people, scientific = 0) {
    const r = await host('import_alumni', { rows: people })
    const skipped = r.skipped + scientific
    setNote(`${r.imported} added${skipped ? ` · ${skipped} skipped (no valid number)` : ''}` +
      (scientific ? '. Some numbers came through as 2.348E+12: in Excel, set the phone column to Text and save again.' : ''))
    setPaste(''); setFile(null); setAdding(false); act('overview')
  }
  function importPaste() { const { people, scientific } = readPeople(paste); addPeople(people, scientific) }
  async function pickFile(e) {
    const files = [...(e.target.files || [])]
    e.target.value = ''
    if (!files.length) return
    const people = []; let scientific = 0
    for (const f of files) {
      const text = await f.text()
      const r = /BEGIN:VCARD/i.test(text) ? readVcf(text) : readPeople(text)
      people.push(...r.people); scientific += r.scientific
    }
    setFile({ name: files.length === 1 ? files[0].name : `${files.length} files`, people, scientific })
  }
  async function pickContacts() {
    try {
      const picked = await navigator.contacts.select(['name', 'tel'], { multiple: true })
      const people = picked
        .map(c => ({ name: String(c.name?.[0] || '').trim(), phone: String(c.tel?.[0] || '').trim() }))
        .filter(p => p.phone)
      if (people.length) setFile({ name: 'your contacts', people, scientific: 0 })
    } catch { /* closed the picker */ }
  }
  async function copy(text, id) {
    try { await navigator.clipboard.writeText(text); setCopied(id); setTimeout(() => setCopied(''), 1500) } catch {}
  }

  return <>
    <div className={s.toolbar}>
      <input className="input" placeholder={`Search ${data.alumni.length} alumni`} value={q} onChange={e => setQ(e.target.value)} />
      <button className="btn btn-ghost btn-sm" onClick={() => setAdding(a => !a)}>{adding ? 'Close' : 'Add people'}</button>
    </div>
    {adding && (
      <div className={s.paste}>
        {file ? <>
          <p className={s.fileLine}>
            <b>{file.people.length}</b> {file.people.length === 1 ? 'person' : 'people'} found in {file.name}
          </p>
          <div className={s.pasteActions}>
            <button className="btn btn-gold btn-sm" onClick={() => addPeople(file.people, file.scientific)} disabled={!file.people.length}>
              Add {file.people.length} to list
            </button>
            <button className="btn btn-ghost btn-sm" onClick={() => setFile(null)}>Choose another</button>
          </div>
        </> : <>
          <textarea className="input" rows={6} placeholder={'One per line, or paste from Excel or Google Sheets:\nTolu Adeyemi, 08012345678'} value={paste} onChange={e => setPaste(e.target.value)} />
          <div className={s.pasteActions}>
            <button className="btn btn-gold btn-sm" onClick={importPaste} disabled={!paste.trim()}>Add to list</button>
            {canPickContacts && <button className="btn btn-ghost btn-sm" onClick={pickContacts}>From my contacts</button>}
            <label className="btn btn-ghost btn-sm">
              Upload file
              <input type="file" multiple accept=".csv,text/csv,.txt,.vcf,text/vcard,text/x-vcard" onChange={pickFile} style={{ display: 'none' }} />
            </label>
          </div>
        </>}
      </div>
    )}
    {note && <p className={s.note}>{note}</p>}

    {toChase.length > 0 && chasing === null && (
      <div className={s.follow}>
        <span><b>{toChase.length}</b> {toChase.length === 1 ? "hasn't" : "haven't"} confirmed since you sent the invite</span>
        <button className="btn btn-gold btn-sm" onClick={() => { setQueue(toChase.map(x => x.inv.id)); setChasing(0) }}>Follow up</button>
      </div>
    )}
    {current && (
      <div className={s.chase}>
        <p className={s.chaseStep}>{chasing + 1} of {queue.length}</p>
        <p className={s.chaseName}>{current.a.name}</p>
        <p className={s.meta}>Last reached {shortDate(lastReach(current.inv))}{current.inv.reminders ? ` · reminded ${current.inv.reminders}×` : ''}</p>
        <div className={s.pasteActions}>
          <a className="btn btn-gold btn-sm" target="_blank" rel="noreferrer"
             href={waLink(reminderText(first(current.a.name), data.edition, alumniLink(current.inv.token), from), current.a.phone)}
             onClick={e => {
               // Open WhatsApp for this person first; only then move the card on, or the link would already point at the next name
               e.preventDefault()
               const url = e.currentTarget.href
               window.open(url, '_blank', 'noopener')
               act('mark_contact', { invite_id: current.inv.id, kind: 'reminded' })
               setTimeout(next, 500)
             }}>Send reminder</a>
          <button className="btn btn-ghost btn-sm" onClick={next}>Skip</button>
          <button className="btn btn-ghost btn-sm" onClick={() => setChasing(null)}>Done</button>
        </div>
      </div>
    )}

    <p className={s.count}>{invitedCount} invited</p>

    <ul className={s.list}>
      {rows.map(({ a, inv, paid }) => (
        <li key={a.id} className={`${s.row} ${inv ? '' : s.dim}`}>
          <div className={s.who}>
            <span className={s.name}>{a.name}</span>
            <span className={s.meta}>{prettyPhone(a.phone)}{paid ? <b className={s.ok}> · confirmed</b>
              : inv?.sent_at ? ` · ${inv.reminders ? `reminded ${shortDate(inv.reminded_at)}` : `sent ${shortDate(inv.sent_at)}`}` : ''}</span>
          </div>
          {!inv
            ? <div className={s.rowActions}>
                <button className="btn btn-ghost btn-sm" onClick={() => act('invite', { alumni_ids: [a.id] })}>Invite</button>
                <button className={s.x} title="Remove from list"
                  onClick={() => window.confirm(`Remove ${a.name} from the list?`) && act('remove_alumni', { alumni_id: a.id })}>×</button>
              </div>
            : <div className={s.rowActions}>
                {!paid && <a className="btn btn-gold btn-sm" target="_blank" rel="noreferrer"
                   href={waLink((inv.sent_at ? reminderText : inviteText)(first(a.name), data.edition, alumniLink(inv.token), from), a.phone)}
                   onClick={() => act('mark_contact', { invite_id: inv.id, kind: inv.sent_at ? 'reminded' : 'sent' })}>{inv.sent_at ? 'Remind' : 'WhatsApp'}</a>}
                <button className="btn btn-ghost btn-sm" onClick={() => copy(alumniLink(inv.token), inv.id)}>{copied === inv.id ? 'Copied' : 'Link'}</button>
                {!paid && <button className={s.x} title="Withdraw invite" onClick={() => act('revoke', { invite_id: inv.id })}>×</button>}
              </div>}
        </li>
      ))}
    </ul>
  </>
}

/* ─────────── Thank you ─────────── */
function thankText(r, data, from) {
  const name = first(r.name), after = data.edition.live_links?.afterroom
  const commit = r.email ? "\n\nWe ran out of time for the 2027 commitments, so look out for an email from me with your private link; it takes two minutes and only you can ever read what you write." : ''
  const next = "\n\nOur first edition of 2027 comes up in the first quarter and seats open on the 1st of March; you'll hear before anyone else."
  if (r.kind === 'guest') return `Hi ${name}, it's ${from} from Nice2Meetya!\n\nThank you for coming last night, and for giving a table of near-strangers your evening - by the end it didn't feel like strangers at all, and I hope you enjoyed it as much as we enjoyed having you.${commit}\n\nYou're on our list now, so you'll hear about our first edition of 2027 before anyone else - seats open on the 1st of March.${after ? ` Till then, the after-room is here if you'd like to keep the conversation going: ${after}` : ''}\n\n${from}`
  return `Hi ${name}, it's ${from} from Nice2Meetya!\n\nThank you for coming out last night; we started as a handful of people at a table and ended as one big family round it, which is exactly the evening I hoped we'd have. Your stories and your takes on the year are a big part of why it worked.${commit}${next}\n\n${from}`
}

function ThankYou({ data, act }) {
  const from = first(data.me?.name) || 'Sam'
  const paid = data.registrations.filter(r => r.status === 'paid' && r.phone)
  const toThank = paid.filter(r => !r.thanked_at)
  const [queue, setQueue] = useState(null)
  const [i, setI] = useState(0)
  const cur = queue ? paid.find(r => r.id === queue[i]) : null
  const next = () => (queue && i + 1 < queue.length ? setI(i + 1) : setQueue(null))
  if (!paid.length) return null
  return <>
    {!queue && (
      <div className={s.follow}>
        <span>{toThank.length ? <><b>{toThank.length}</b> still to thank</> : 'Everyone has been thanked'}</span>
        {toThank.length > 0 && <button className="btn btn-gold btn-sm" onClick={() => { setQueue(toThank.map(r => r.id)); setI(0) }}>Say thank you</button>}
      </div>
    )}
    {cur && (
      <div className={s.chase}>
        <p className={s.chaseStep}>{i + 1} of {queue.length}</p>
        <p className={s.chaseName}>{cur.name}</p>
        <p className={s.meta}>{cur.kind === 'guest' ? 'First-timer' : 'Alumnus'}</p>
        <div className={s.pasteActions}>
          <a className="btn btn-gold btn-sm" target="_blank" rel="noreferrer" href={waLink(thankText(cur, data, from), cur.phone)}
             onClick={e => {
               e.preventDefault()
               window.open(e.currentTarget.href, '_blank', 'noopener')
               act('mark_thanked', { registration_id: cur.id })
               setTimeout(next, 500)
             }}>Send thank you</a>
          <button className="btn btn-ghost btn-sm" onClick={next}>Skip</button>
          <button className="btn btn-ghost btn-sm" onClick={() => setQueue(null)}>Done</button>
        </div>
      </div>
    )}
  </>
}

/* ─────────── Room ─────────── */
function Room({ data, act }) {
  const paid = data.registrations.filter(r => r.status === 'paid')
  const pending = data.registrations.filter(r => r.status === 'pending')
  const entry = paid.reduce((t, r) => t + r.entry_kobo, 0)
  const food = paid.reduce((t, r) => t + r.food_kobo, 0)
  const groups = data.invites.filter(i => !i.revoked).map(inv => {
    const regs = data.registrations.filter(r => r.invite_id === inv.id)
    // Guests their alumnus has named who haven't started paying yet
    const named = (data.passes || []).filter(p => p.invite_id === inv.id && !regs.some(r => r.pass_id === p.id))
    return { alumnus: data.alumni.find(a => a.id === inv.alumni_id), regs, named }
  }).filter(g => g.regs.length || g.named.length)
  const namedCount = groups.reduce((t, g) => t + g.named.length, 0)
  const cap = data.edition.max_seats

  return <>
    <div className={s.stats}>
      <div><b>{paid.length}{cap ? <small> / {cap}</small> : ''}</b><span>confirmed</span></div>
      <div><b>{paid.filter(r => r.kind === 'guest').length}</b><span>new faces</span></div>
      <div><b>{naira(entry)}</b><span>entry</span></div>
      <div><b>{naira(food)}</b><span>food</span></div>
    </div>
    <ThankYou data={data} act={act} />
    {(pending.length > 0 || namedCount > 0) && <p className={s.note}>
      {[pending.length && `${pending.length} started but haven't paid`, namedCount && `${namedCount} named but not paid`].filter(Boolean).join(' · ')}
    </p>}
    <ul className={s.list}>
      {groups.map(g => (
        <li key={g.alumnus?.id} className={s.group}>
          {g.regs.sort((a, b) => (a.kind === 'alumni' ? -1 : 1)).map(r => (
            <div key={r.id} className={`${s.person} ${r.kind === 'guest' ? s.guest : ''} ${r.status !== 'paid' ? s.dim : ''}`}>
              <span className={s.name}>{r.name}</span>
              <span className={s.meta}>
                {r.kind === 'guest' ? `via ${first(g.alumnus?.name)}` : 'alumnus'}
                {r.status !== 'paid' && ' · awaiting payment'}
                {r.thanked_at && ' · thanked'}
                {r.about && ` · ${r.about}`}
              </span>
            </div>
          ))}
          {g.named.map(p => (
            <div key={p.id} className={`${s.person} ${s.guest} ${s.dim}`}>
              <span className={s.name}>{p.name}</span>
              <span className={s.meta}>via {first(g.alumnus?.name)} · named, not paid</span>
            </div>
          ))}
        </li>
      ))}
    </ul>
    {!groups.length && <p className={s.empty}>No one yet.</p>}
  </>
}

/* ─────────── Kitchen ─────────── */
function Kitchen({ data }) {
  const [copied, setCopied] = useState(false)
  const paid = data.registrations.filter(r => r.status === 'paid')
  const tally = {}
  paid.forEach(r => r.items.forEach(i => { tally[i.name] = (tally[i.name] || 0) + i.qty }))
  const dishes = Object.entries(tally).sort((a, b) => b[1] - a[1])
  const food = paid.reduce((t, r) => t + r.food_kobo, 0)

  const text = [
    `Nice2Meetya! ${data.edition.title} — ${data.edition.date_label}`,
    `${paid.length} guests\n`,
    'TOTALS', ...dishes.map(([n, q]) => `${q} × ${n}`),
    '\nBY GUEST', ...paid.map(r => `${r.name}: ${r.items.length ? r.items.map(i => `${i.qty}× ${i.name}`).join(', ') : 'covered by their host'}`),
  ].join('\n')

  return <>
    <ul className={s.list}>
      {dishes.map(([n, q]) => (
        <li key={n} className={s.dishRow}><b>{q}</b><span>{n}</span></li>
      ))}
    </ul>
    {!dishes.length ? <p className={s.empty}>No paid orders yet.</p> : <>
      <p className={s.foodTotal}>{naira(food)} owed to venue</p>
      <button className="btn btn-gold" style={{ width: '100%' }}
        onClick={async () => { try { await navigator.clipboard.writeText(text); setCopied(true); setTimeout(() => setCopied(false), 1500) } catch {} }}>
        {copied ? 'Copied' : 'Copy order for the venue'}
      </button>
    </>}
  </>
}

/* ─────────── Commitments ─────────── */
function Commitments({ from }) {
  const [st, setSt] = useState(null)
  const [busy, setBusy] = useState(false)
  const [note, setNote] = useState('')
  useEffect(() => { host('commitment_stats').then(setSt).catch(e => setNote(e.message)) }, [])
  async function invite() {
    setBusy(true); setNote('')
    try {
      const r = await host('commitments_invite')
      setSt(r.stats)
      setNote(`${r.sent} emailed${r.failed ? ` · ${r.failed} failed` : ''}`)
    } catch (e) { setNote(e.message) }
    setBusy(false)
  }
  if (!st) return note ? <p className={s.err}>{note}</p> : <p className={s.empty}>Loading…</p>
  const nudge = p => `Hi ${first(p.name)}, it's ${from}. Your 2027 commitment page is waiting: ${window.location.origin}/c/${p.token}\n\nOnly you can read what you write there.`
  return <>
    <div className={s.stats}>
      <div><b>{st.written}</b><span>written</span></div>
      <div><b>{st.invited}</b><span>emailed</span></div>
      <div><b>{st.seats}</b><span>confirmed seats</span></div>
      <div><b>{st.latest ? (st.latest.average ?? '–') : '–'}</b><span>last check-in</span></div>
    </div>
    <p className={s.note}>The morning after the Reunion, email everyone who paid a link to write down their 2027 commitment. What they write is locked on their phone; nobody here can read it, so you only ever see counts.</p>
    <button className="btn btn-gold" style={{ width: '100%', margin: '14px 0 6px' }} disabled={busy} onClick={invite}>
      {busy ? 'Sending…' : st.invited ? 'Email anyone not yet sent' : 'Email everyone their commitment link'}
    </button>
    {note && <p className={s.note}>{note}</p>}
    {st.pending.length > 0 && <>
      <p className={s.count} style={{ marginTop: 26 }}>{st.pending.length} haven't written theirs</p>
      <ul className={s.list}>
        {st.pending.map(p => (
          <li key={p.token} className={s.row}>
            <div className={s.who}><span className={s.name}>{p.name}</span></div>
            <a className="btn btn-ghost btn-sm" target="_blank" rel="noreferrer" href={waLink(nudge(p), p.phone)}>Nudge</a>
          </li>
        ))}
      </ul>
    </>}
  </>
}

/* ─────────── Setup ─────────── */
function Setup({ data, act }) {
  const ed = data.edition
  const [f, setF] = useState({
    date_label: ed.date_label, venue_label: ed.venue_label,
    fee: ed.guest_fee_kobo / 100, seats: ed.guests_per_alumnus, is_open: ed.is_open, max: ed.max_seats || '',
    // datetime-local wants local time; the database holds UTC
    close: ed.orders_close_at ? (d => new Date(d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16))(new Date(ed.orders_close_at)) : '',
  })
  const [dish, setDish] = useState(null)
  const up = k => e => setF(x => ({ ...x, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }))
  const save = () => act('save_edition', { patch: {
    date_label: f.date_label, venue_label: f.venue_label,
    guest_fee_kobo: Math.round(Number(f.fee) * 100), guests_per_alumnus: Number(f.seats), max_seats: Number(f.max) > 0 ? Math.floor(Number(f.max)) : null,
    is_open: f.is_open, orders_close_at: f.close ? new Date(f.close).toISOString() : null,
  } })

  return <>
    <p className={s.h}>Edition</p>
    <label className={s.f}><span>Date & time</span><input className="input" value={f.date_label} onChange={up('date_label')} /></label>
    <label className={s.f}><span>Venue · shown after payment</span><input className="input" value={f.venue_label} onChange={up('venue_label')} /></label>
    <div className={s.two}>
      <label className={s.f}><span>Guest entry ₦</span><input className="input" type="number" value={f.fee} onChange={up('fee')} /></label>
      <label className={s.f}><span>Seats per alumnus</span><input className="input" type="number" min="0" max="5" value={f.seats} onChange={up('seats')} /></label>
      <label className={s.f}><span>Room holds · blank for no limit</span><input className="input" type="number" min="1" value={f.max} onChange={up('max')} /></label>
    </div>
    <label className={s.f}><span>Food orders close</span><input className="input" type="datetime-local" value={f.close} onChange={up('close')} /></label>
    <label className={s.check}><input type="checkbox" checked={f.is_open} onChange={up('is_open')} /> Registration open</label>
    <button className="btn btn-gold btn-sm" onClick={save}>Save</button>

    <p className={s.h} style={{ marginTop: 40 }}>Menu</p>
    <ul className={s.list}>
      {data.menu.filter(m => m.active).map(m => (
        <li key={m.id} className={s.row}>
          <div className={s.who}>
            <span className={s.name}>{m.name}</span>
            <span className={s.meta}>{m.category} · {naira(m.price_kobo)}</span>
          </div>
          <div className={s.rowActions}>
            <button className="btn btn-ghost btn-sm" onClick={() => setDish({ ...m, price: m.price_kobo / 100 })}>Edit</button>
            <button className={s.x} onClick={() => act('remove_menu_item', { id: m.id })}>×</button>
          </div>
        </li>
      ))}
    </ul>
    {dish ? (
      <div className={s.paste}>
        <input className="input" placeholder="Dish" value={dish.name} onChange={e => setDish({ ...dish, name: e.target.value })} />
        <input className="input" placeholder="Short description" value={dish.description} onChange={e => setDish({ ...dish, description: e.target.value })} />
        <div className={s.two}>
          <input className="input" placeholder="Category" value={dish.category} onChange={e => setDish({ ...dish, category: e.target.value })} />
          <input className="input" type="number" placeholder="Price ₦" value={dish.price} onChange={e => setDish({ ...dish, price: e.target.value })} />
        </div>
        <div className={s.rowActions}>
          <button className="btn btn-gold btn-sm" onClick={async () => {
            await act('save_menu_item', { item: { ...dish, price_kobo: Math.round(Number(dish.price) * 100) } }); setDish(null)
          }}>Save dish</button>
          <button className="btn btn-ghost btn-sm" onClick={() => setDish(null)}>Cancel</button>
        </div>
      </div>
    ) : (
      <button className="btn btn-ghost btn-sm" onClick={() => setDish({ name: '', description: '', category: 'Mains', price: '', sort: data.menu.length + 1 })}>Add dish</button>
    )}

    <p className={s.h} style={{ marginTop: 40 }}>Email</p>
    <p className={s.meta}>Commitment links go out by email after the night. Send yourself one first to be sure it arrives.</p>
    <button className="btn btn-ghost btn-sm" onClick={() => act('test_email')}>Send me a test email</button>

    <p className={s.h} style={{ marginTop: 40 }}>After the night</p>
    <p className={s.meta}>Adds everyone who came as a guest to your list, so they get the next invite.</p>
    <button className="btn btn-ghost btn-sm" onClick={() => act('add_guests_to_alumni')}>Add guests to the list</button>
    {data.notice && <p className={s.meta} style={{ marginTop: 16, color: 'var(--gold, #c9a84c)' }}>{data.notice}</p>}
  </>
}

/* ─────────── Shell ─────────── */
const TABS = ['Invites', 'Room', 'Kitchen', 'Tonight', 'Commitments', 'Setup']

export default function HostReg() {
  const [authed, setAuthed] = useState(MOCK)
  const [checking, setChecking] = useState(!MOCK)
  const [data, setData] = useState(null)
  const [tab, setTab] = useState('Invites')
  const [err, setErr] = useState('')

  useEffect(() => {
    if (MOCK) return
    supabase.auth.getSession().then(({ data }) => { setAuthed(!!data.session); setChecking(false) })
    const { data: sub } = supabase.auth.onAuthStateChange((_e, session) => setAuthed(!!session))
    return () => sub.subscription.unsubscribe()
  }, [])

  async function act(action, body) {
    setErr('')
    try { setData(await host(action, body)) }
    catch (e) {
      setErr(e.message)
      if (/authori/i.test(e.message)) { await supabase.auth.signOut(); setAuthed(false) }
    }
  }
  useEffect(() => { if (authed) act('overview') }, [authed])

  if (checking) return null
  if (!authed) return <div className={s.page}><Login /></div>

  return (
    <div className={s.page}>
      <div className={s.col}>
        <header className={s.head}>
          <p className={s.brand}>NICE2<span>MEETYA!</span></p>
          <p className={s.sub}>{data ? `${data.edition.title} · ${data.edition.theme}` : ''}</p>
          <a className={s.back} href="/host">All events</a>
        </header>
        <nav className={s.tabs}>
          {TABS.map(t => <button key={t} className={t === tab ? s.on : ''} onClick={() => setTab(t)}>{t}</button>)}
        </nav>
        {err && <p className={s.err}>{err}</p>}
        {!data ? <p className={s.empty}>Loading…</p> : <>
          {tab === 'Invites' && <Invites data={data} act={act} />}
          {tab === 'Room' && <Room data={data} act={act} />}
          {tab === 'Kitchen' && <Kitchen data={data} />}
          {tab === 'Tonight' && <Tonight data={data} act={act} />}
          {tab === 'Setup' && <Setup data={data} act={act} />}
          {tab === 'Commitments' && <Commitments from={first(data.me?.name) || 'Sam'} />}
        </>}
      </div>
    </div>
  )
}
