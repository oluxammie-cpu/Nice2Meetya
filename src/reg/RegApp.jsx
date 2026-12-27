import { useEffect, useMemo, useState } from 'react'
import { reg, naira, cardFee, guestLink, waLink } from './api.js'
import s from './Reg.module.css'

/* ─────────── Shared pieces ─────────── */

function Masthead({ edition }) {
  return (
    <header className={s.mast}>
      <p className={s.presenter}>Maison des Nobles</p>
      <h1 className={s.wordmark}>NICE2<span>MEETYA!</span></h1>
      {edition && <>
        <p className={s.edition}>{edition.title} · {edition.theme}</p>
        {edition.line && <p className={s.line}>{edition.line}</p>}
      </>}
    </header>
  )
}

function Shell({ edition, children }) {
  return <main className={s.page}><div className={s.col}><Masthead edition={edition} />{children}</div></main>
}

// cart: { [dishId]: [ picks[], picks[], … ] } — one entry per plate, picks follow the dish's options
const optsOf = d => Array.isArray(d.options) ? d.options : []

function Menu({ menu, cart, setCart, prefix = 'menu-', jumpBar = true }) {
  const cats = useMemo(() => {
    const m = new Map()
    menu.forEach(d => { if (!m.has(d.category)) m.set(d.category, []); m.get(d.category).push(d) })
    return [...m]
  }, [menu])
  const add = d => setCart(c => {
    const plates = c[d.id] || []
    return plates.length >= 5 ? c : { ...c, [d.id]: [...plates, optsOf(d).map(() => '')] }
  })
  const drop = d => setCart(c => ({ ...c, [d.id]: (c[d.id] || []).slice(0, -1) }))
  const pick = (d, plate, k, v) => setCart(c => ({
    ...c, [d.id]: c[d.id].map((p, i) => i === plate ? p.map((x, j) => j === k ? v : x) : p),
  }))

  const anchor = cat => prefix + cat.toLowerCase().replace(/[^a-z0-9]+/g, '-')
  const jump = cat => document.getElementById(anchor(cat))?.scrollIntoView({ behavior: 'smooth', block: 'start' })

  return <>
    {jumpBar && cats.length > 1 && (
      <nav className={s.jump}>
        {cats.map(([cat]) => <button key={cat} onClick={() => jump(cat)}>{cat}</button>)}
      </nav>
    )}
    <div className={s.menuGrid}>
  {cats.map(([cat, dishes]) => (
    <div key={cat} id={anchor(cat)} className={s.catBlock}>
      <p className={s.cat}>{cat}</p>
      {dishes.map(d => {
        const plates = cart[d.id] || []
        const n = plates.length
        const opts = optsOf(d)
        return (
          <div key={d.id} className={`${s.dishWrap} ${n ? s.dishOn : ''}`}>
            <div className={s.dish}>
              <div className={s.dishText}>
                <div className={s.dishName}>{d.name}</div>
                {d.description && <div className={s.dishDesc}>{d.description}</div>}
                <div className={s.dishPrice}>{naira(d.price_kobo)}</div>
              </div>
              <div className={s.stepper}>
                {n > 0 && <>
                  <button className={s.stepBtn} onClick={() => drop(d)} aria-label={`Remove ${d.name}`}>−</button>
                  <span className={s.qty}>{n}</span>
                </>}
                <button className={`${s.stepBtn} ${n ? '' : s.stepAdd}`} onClick={() => add(d)} aria-label={`Add ${d.name}`}>+</button>
              </div>
            </div>
            {opts.length > 0 && plates.map((p, i) => (
              <div key={i} className={s.picks}>
                {n > 1 && <span className={s.plate}>{i + 1}</span>}
                {opts.map((o, k) => (
                  <select key={k} className={`${s.select} ${p[k] ? '' : s.selectEmpty}`}
                    value={p[k]} onChange={e => pick(d, i, k, e.target.value)} aria-label={`${o.label} for ${d.name}`}>
                    <option value="" disabled>{o.label}</option>
                    {o.choices.map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                ))}
              </div>
            ))}
          </div>
        )
      })}
    </div>
  ))}
    </div>
  </>
}

function Field({ label, ...props }) {
  return (
    <label className={s.field} style={{ display: 'block' }}>
      <span className={s.label}>{label}</span>
      <input className={s.input} {...props} />
    </label>
  )
}

const ME_KEY = 'n2my_me'
const savedMe = () => { try { return localStorage.getItem(ME_KEY) || '' } catch { return '' } }
const saveMe = v => { try { localStorage.setItem(ME_KEY, v) } catch {} }

function GiveSeats({ alumniToken, guests: initial = [], total, edition, covered = false, drinkCovered = false }) {
  const [guests, setGuests] = useState(initial)
  const [adding, setAdding] = useState(false)
  const [g, setG] = useState({ name: '', phone: '', me: savedMe() })
  const [askMe, setAskMe] = useState(!savedMe())
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const [copied, setCopied] = useState('')
  const fee = naira(edition.guest_fee_kobo)
  const by = edition.close_label === '25 December' ? 'Christmas Day' : edition.close_label
  const pays = covered && drinkCovered ? `Entry is ${fee}. Your food and drink are on me.`
    : covered ? `Entry is ${fee}. Dinner is on me, so you only add a drink.`
    : drinkCovered ? `Entry is ${fee}. Your drink is on me; food is ordered and paid for separately when you register.`
    : `Entry is ${fee}. Food and drinks are ordered and paid for separately when you register.`
  const message = (x) => `Hi ${x.name.split(' ')[0]}, I'm saving you a seat at The Reunion · 2026, Nice2Meetya!'s year-end evening. *${edition.date_label}.* It's by invitation, and one of my two seats is yours.\n\n${pays}${x.held ? `\n\nI'd love to have you there. I'm keeping the seat for you until ${x.held}. If the date doesn't work, no harm done; just let me know. I'll miss you, but I'll have to offer it to someone else.` : by ? ` Please confirm by ${by}.` : ''}\n\nThis link only works with your number: ${guestLink(x.token)}`
  const nudge = (x) => `Hi ${x.name.split(' ')[0]}, just a gentle nudge on the seat I saved you at the Nice2Meetya! Reunion - ${edition.date_label}. I'd really love to have you there; it's held for you until ${x.held}, and after that I'll have to offer it to someone else.\n\nYour seat: ${guestLink(x.token)}`
  const mark = (x) => reg('mark_pass', { token: alumniToken, pass: x.token }).then(r => setGuests(r.guests)).catch(() => {})
  const left = Math.max(0, total - guests.length)
  const allIn = guests.length >= total && guests.every(x => x.status === 'confirmed')

  async function call(action, extra) {
    setBusy(true); setErr('')
    try {
      const r = await reg(action, { token: alumniToken, me: g.me, ...extra })
      saveMe(g.me); setAskMe(false); setGuests(r.guests); return true
    } catch (e) {
      setErr(e.message); if (/own number/i.test(e.message)) setAskMe(true); return false
    } finally { setBusy(false) }
  }
  async function save() {
    if (await call('add_guest', { name: g.name, phone: g.phone })) { setG(v => ({ ...v, name: '', phone: '' })); setAdding(false) }
  }
  async function copy(x) {
    try { await navigator.clipboard.writeText(message(x)); setCopied(x.token); setTimeout(() => setCopied(''), 1800) } catch {}
  }

  return (
    <section className={s.give}>
      <p className={s.giveKick}>{allIn ? 'Your guests' : 'Yours to give'}</p>
      <h3 className={s.giveTitle}>
        {allIn ? 'Both seats are filled.' : <><em>{total}</em> seats for people worth knowing.</>}
      </h3>
      <p className={s.body}>
        {allIn ? 'Thank you for bringing good people.'
          : covered && drinkCovered ? `You've covered their food and drink. They pay ${fee} to get in.`
          : covered ? `You've covered their food. They pay ${fee} entry and a drink.`
          : drinkCovered ? `You've covered their drinks. They pay ${fee} to get in and pay for their own food.`
          : `They pay ${fee} to get in, then pay separately for their own food and drink.`}
        {!allIn && " Bring people who haven't been to Nice2Meetya! before. Each gets a personal link that only works with their number, and 48 hours to confirm."}
      </p>
      <ul className={s.tickets}>
        {Array.from({ length: total }, (_, i) => {
          const x = guests[i]
          if (!x) return (
            <li key={i} className={s.ticketOpen}>
              <span className={s.ticketNo}>Seat {i + 1}</span>
              <button className={s.ticketAdd} onClick={() => { setAdding(true); setErr('') }}>Name a guest</button>
            </li>
          )
          return (
            <li key={i} className={s.ticket}>
              <span className={s.ticketNo}>Seat {i + 1}</span>
              <span className={s.ticketName}>{x.name}</span>
              <span className={x.status === 'confirmed' ? s.guestOk : s.guestWait}>
                {x.status === 'confirmed' ? 'Confirmed' : x.status === 'paying' ? 'Paying now'
                  : x.status === 'expired' ? 'Hold ended' : x.held ? `Held till ${x.held}` : 'Not paid yet'}
              </span>
              {x.status !== 'confirmed' && <div className={s.ticketActions}>
                {x.status === 'expired'
                  ? <button onClick={() => call('renew_guest', { pass: x.token })}>Give more time</button>
                  : <>
                    <a href={waLink(x.sent ? nudge(x) : message(x), x.phone)} target="_blank" rel="noreferrer" onClick={() => mark(x)}>{x.sent ? 'Remind' : 'Send'}</a>
                    <button onClick={() => copy(x)}>{copied === x.token ? 'Copied' : 'Copy'}</button>
                  </>}
                <button onClick={() => window.confirm(`Free ${x.name}'s seat? Their link stops working.`) && call('remove_guest', { pass: x.token })}>Remove</button>
              </div>}
            </li>
          )
        })}
      </ul>
      {adding && left > 0 && (
        <div className={s.addGuest}>
          <Field label="Guest's full name" value={g.name} onChange={e => setG({ ...g, name: e.target.value })} autoComplete="off" />
          <Field label="Guest's phone number" type="tel" inputMode="tel" placeholder="080…" value={g.phone} onChange={e => setG({ ...g, phone: e.target.value })} autoComplete="off" />
          {askMe && <Field label="Your own number · to confirm it's you" type="tel" inputMode="tel" placeholder="080…" value={g.me} onChange={e => setG({ ...g, me: e.target.value })} autoComplete="tel" />}
          <div className={s.actions}>
            <button className="btn btn-gold" disabled={busy || !g.name.trim() || !g.phone.trim() || !g.me.trim()} onClick={save}>{busy ? 'Saving…' : 'Save seat'}</button>
            <button className="btn btn-ghost" onClick={() => { setAdding(false); setErr('') }}>Cancel</button>
          </div>
        </div>
      )}
      {err && <p className={s.error}>{err}</p>}
      {!adding && guests.some(x => x.status === 'invited') &&
        <p className={s.sectionNote}>Tap Send to open WhatsApp with their personal link.</p>}
    </section>
  )
}

/* ─────────── Invite (alumnus or guest) ─────────── */

function Invite({ kind, token }) {
  const [data, setData] = useState(null)
  const [err, setErr] = useState('')
  const [cart, setCart] = useState({})
  const [guestCart, setGuestCart] = useState({})
  const [forGuests, setForGuests] = useState(false)
  const [form, setForm] = useState({ name: '', phone: '', email: '', about: '' })
  const [busy, setBusy] = useState(false)
  const [payErr, setPayErr] = useState('')

  useEffect(() => {
    reg('lookup', { kind, token }).then(setData).catch(e => setErr(e.message))
  }, [kind, token])

  if (err) return <Shell><p className={s.muted}>{err}</p></Shell>
  if (!data) return <Shell><p className={s.loading}>One moment</p></Shell>

  const { edition, menu } = data
  const isGuest = kind === 'guest'
  const entry = isGuest ? edition.guest_fee_kobo : 0
  const plates = d => (cart[d.id] || []).length
  const gPlates = d => (guestCart[d.id] || []).length
  const guestMenu = menu.filter(d => !d.covers_guests && (d.is_drink || d.is_meal !== false))
  const gFood = isGuest ? 0 : guestMenu.reduce((t, d) => t + gPlates(d) * d.price_kobo, 0)
  const gMeals = guestMenu.filter(d => !d.is_drink).reduce((t, d) => t + gPlates(d), 0)
  const gDrinks = guestMenu.filter(d => d.is_drink).reduce((t, d) => t + gPlates(d), 0)
  const overCap = gMeals > edition.guests_per_alumnus || gDrinks > edition.guests_per_alumnus
  const food = menu.reduce((t, d) => t + plates(d) * d.price_kobo, 0) + gFood
  const fee = cardFee(entry + food)
  const covered = isGuest && !!data.tableCovered
  const drinkCovered = isGuest && !!data.drinkCovered
  const hasMeal = covered || menu.some(d => d.is_meal !== false && !d.is_drink && plates(d) > 0)
  const hasDrink = drinkCovered || !menu.some(d => d.is_drink) || menu.some(d => d.is_drink && plates(d) > 0)
  const picksDone = [cart, guestCart].every(c => Object.values(c).every(ps => ps.every(p => p.every(Boolean))))
  const up = k => e => setForm(f => ({ ...f, [k]: e.target.value }))
  const ready = hasMeal && hasDrink && picksDone && !overCap && form.phone.trim() && form.email.trim()
  // Name the first dropdown still empty, e.g. "Choose flavour for Chivita juice"
  const missingPick = (() => {
    for (const [c, list] of [[cart, menu], [guestCart, menu]]) for (const [id, ps] of Object.entries(c)) {
      const d = list.find(x => x.id === id); if (!d) continue
      for (const p of ps) { const k = p.findIndex(v => !v); if (k >= 0) return `Choose ${(d.options?.[k]?.label || 'option').toLowerCase()} for ${d.name}` }
    }
    return 'Choose your options'
  })()
  const payLabel = busy ? 'Opening payment…'
    : !form.phone.trim() ? 'Add your phone number above'
    : !form.email.trim() ? 'Add your email above'
    : !hasMeal ? 'Choose a dish'
    : !hasDrink ? 'Choose a drink'
    : !picksDone ? missingPick
    : overCap ? `Up to ${edition.guests_per_alumnus} dishes and drinks for guests`
    : `Confirm & pay ${naira(entry + food + fee)}`

  // Already confirmed alumnus coming back to their link
  if (data.confirmed) {
    return (
      <Shell edition={edition}>
        <div className={s.center}>
          <div className={s.seal}>✦</div>
          <h2 className={s.hello}>You're in, <em>{data.firstName}</em>.</h2>
          <p className={s.body}>{edition.date_label}</p>
          <p className={s.body}>{data.venue_label}</p>
        </div>
        <GiveSeats alumniToken={data.alumniToken} guests={data.guests || []} total={edition.guests_per_alumnus} edition={edition} covered={!!data.tableCovered} drinkCovered={!!data.drinkCovered} />
      </Shell>
    )
  }
  if (!edition.open) return <Shell edition={edition}><p className={s.muted}>Registration for this edition has closed.</p></Shell>
  if (isGuest && data.seatsLeft === 0) {
    return <Shell edition={edition}><p className={s.muted}>You're already confirmed. See you on {edition.date_label.split(' · ')[0]}.</p></Shell>
  }

  if (data.full) return <Shell edition={edition}><p className={s.muted}>The room is full. Every seat has been taken.</p></Shell>

  async function pay() {
    setBusy(true); setPayErr('')
    try {
      const flat = c => Object.entries(c).flatMap(([id, ps]) => ps.map(picks => ({ id, qty: 1, picks })))
      const items = flat(cart)
      const guestItems = isGuest ? [] : flat(guestCart)
      if (!isGuest) saveMe(form.phone)
      const res = await reg('start', { kind, token, ...form, items, guestItems })
      window.location.assign(res.authorization_url)
    } catch (e) { setPayErr(e.message); setBusy(false) }
  }

  return (
    <Shell edition={edition}>
      {isGuest ? <>
        <h2 className={s.hello}><em>{data.hostFirstName}</em> saved you a seat, {data.guestName?.split(' ')[0]}.</h2>
        {data.heldUntil && <p className={s.held}>{data.hostFirstName} would love to have you there. Your seat is kept for you until {data.heldUntil}. If the date doesn't work, no harm done. We'll miss you, but {data.hostFirstName} will have to offer it to someone else.</p>}
        <p className={s.body}>We're ending the year with the people we've met at Nice2Meetya! over the editions, and the people they vouch for. You come recommended.</p>
        <p className={s.body}>Entry is <b>{naira(edition.guest_fee_kobo)}</b>. {
          covered && drinkCovered ? `${data.hostFirstName} has covered your food and drink, so entry is all you pay.`
          : covered ? `${data.hostFirstName} has covered your food, so you only add a drink below.`
          : drinkCovered ? `${data.hostFirstName} has covered your drink. Order your food below and it's added to your bill.`
          : "Your food and drink are not included. Order them below and they're added to your bill."}</p>
      </> : <>
        <h2 className={s.hello}>Welcome back, <em>{data.firstName}</em>.</h2>
        <p className={s.body}>We're ending the year with the people we've met at Nice2Meetya! over the editions. This one is by invitation, and your seat is on us. You pre-order your own food and drink below.</p>
      </>}
      <div className={s.date}><span>{edition.date_label}</span><span>Lagos</span></div>

      <section className={s.section}>
        <p className={s.sectionTitle}>{isGuest ? 'About you' : 'Confirm it’s you'}</p>
        <p className={s.sectionNote}>{isGuest ? `This seat is saved for ${data.guestName}. Use your number ending ${data.phoneEnds}.` : 'Use the number you came with before.'}</p>
        <Field label="Phone number" type="tel" inputMode="tel" placeholder="080…" value={form.phone} onChange={up('phone')} autoComplete="tel" />
        <Field label="Email · for your receipt" type="email" value={form.email} onChange={up('email')} autoComplete="email" />
        {isGuest && <Field label="What you do, in a line · optional" maxLength={140} value={form.about} onChange={up('about')} />}
      </section>

      <section className={s.section}>
        <p className={s.sectionTitle}>Order your food and drink</p>
        <p className={s.sectionNote}>Everyone pre-orders, so the whole room is served together. Your seat is only confirmed once this is done.</p>
        <div className={s.needs}>
          <div className={hasMeal ? s.needDone : s.need}>
            <span className={s.tick}>{hasMeal ? '✓' : '1'}</span>
            <span>{covered ? <>Food is covered by {data.hostFirstName}</> : <><b>A dish</b> · required</>}</span>
          </div>
          {menu.some(d => d.is_drink) && <div className={hasDrink ? s.needDone : s.need}>
            <span className={s.tick}>{hasDrink ? '✓' : covered ? '1' : '2'}</span>
            <span>{drinkCovered ? <>Drink is covered by {data.hostFirstName}</> : <><b>A drink</b> · required, water counts</>}</span>
          </div>}
        </div>
        <Menu menu={menu} cart={cart} setCart={setCart} />
      </section>

      {!isGuest && (
        <section className={s.section}>
          <p className={s.sectionTitle}>For your guests</p>
          <p className={s.sectionNote}>Optional. To cover their meal we recommend the sharing platter above, which feeds three. Or choose a dish and a drink for each of them here, up to {edition.guests_per_alumnus} of each.</p>
          {!forGuests
            ? <button className="btn btn-ghost" onClick={() => setForGuests(true)}>Choose for my guests</button>
            : <Menu menu={guestMenu} cart={guestCart} setCart={setGuestCart} prefix="guests-" jumpBar={false} />}
        </section>
      )}

      <section className={s.bill}>
        <div className={s.billRow}><span>Entry</span>{isGuest ? <span>{naira(entry)}</span> : <span className={s.free}>On the house</span>}</div>
        {(food - gFood > 0 || !covered) && <div className={s.billRow}><span>Food & drinks</span><span>{naira(food - gFood)}</span></div>}
        {gFood > 0 && <div className={s.billRow}><span>For your guests</span><span>{naira(gFood)}</span></div>}
        {fee > 0 && <div className={s.billRow}><span>Card fee</span><span>{naira(fee)}</span></div>}
        <div className={s.billTotal}><span>Total</span><span>{naira(entry + food + fee)}</span></div>
        <button className={`btn btn-gold ${s.pay}`} disabled={!ready || busy} onClick={pay}>
          {payLabel}
        </button>
        {payErr && <p className={s.error}>{payErr}</p>}
        <p className={s.fine}>Secure payment by Paystack. Food is prepared ahead, so orders are final.</p>
      </section>
    </Shell>
  )
}

/* ─────────── After payment ─────────── */

function Done() {
  const reference = new URLSearchParams(window.location.search).get('reference')
    || new URLSearchParams(window.location.search).get('trxref')
  const [data, setData] = useState(null)
  const [err, setErr] = useState('')

  useEffect(() => {
    if (!reference) { setErr('Missing payment reference.'); return }
    let tries = 0, stop = false
    async function poll() {
      try {
        const d = await reg('status', { reference })
        if (stop) return
        setData(d)
        if (d.status === 'pending' && ++tries < 10) setTimeout(poll, 3000)
      } catch (e) { setErr(e.message) }
    }
    poll()
    return () => { stop = true }
  }, [reference])

  if (err) return <Shell><p className={s.muted}>{err}</p></Shell>
  if (!data) return <Shell><p className={s.loading}>Confirming your payment</p></Shell>
  const { edition } = data

  if (data.status === 'pending') {
    return <Shell edition={edition}><p className={s.muted}>We haven't received confirmation from Paystack yet. If you were charged, you're safe — refresh in a minute. Reference: {reference}</p></Shell>
  }
  if (data.status !== 'paid') {
    return <Shell edition={edition}><p className={s.muted}>Something's off with this payment. Message your host with this reference and it'll be sorted: {reference}</p></Shell>
  }

  return (
    <Shell edition={edition}>
      <div className={s.center}>
        <div className={s.seal}>✦</div>
        <h2 className={s.hello}>You're in, <em>{data.firstName}</em>.</h2>
        <p className={s.body}>{edition.date_label}</p>
        <p className={s.body}>{data.venue_label}</p>
      </div>

      <section className={s.bill}>
        {data.items.map((i, k) => (
          <div key={k} className={s.billRow}><span>{i.qty} × {i.name}</span><span>{naira(i.qty * i.unit_kobo)}</span></div>
        ))}
        {data.entry_kobo > 0 && <div className={s.billRow}><span>Entry</span><span>{naira(data.entry_kobo)}</span></div>}
        {data.fee_kobo > 0 && <div className={s.billRow}><span>Card fee</span><span>{naira(data.fee_kobo)}</span></div>}
        <div className={s.billTotal}><span>Paid</span><span>{naira(data.total_kobo)}</span></div>
      </section>

      {data.kind === 'alumni' && data.alumniToken &&
        <GiveSeats alumniToken={data.alumniToken} guests={[]} total={edition.guests_per_alumnus} edition={edition} covered={!!data.tableCovered} drinkCovered={!!data.drinkCovered} />}
    </Shell>
  )
}

/* ─────────── Router ─────────── */

export default function RegApp() {
  const parts = window.location.pathname.split('/').filter(Boolean) // ['ix', ...]
  if (parts[1] === 'done') return <Done />
  if (parts[1] === 'g' && parts[2]) return <Invite kind="guest" token={parts[2]} />
  if (parts[1]) return <Invite kind="alumni" token={parts[1]} />
  return <Shell><p className={s.muted}>This edition is by invitation. Your host will send you a personal link.</p></Shell>
}
