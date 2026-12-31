// One door for every host task on the site. Email sign-in; the hosts table decides who gets in.
import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase.js'
import { host, MOCK } from '../reg/api.js'
import { Login } from '../reg/HostReg.jsx'
import HostView from '../components/HostView.jsx'
import s from '../reg/Host.module.css'
import h from './HostHome.module.css'

export default function HostHome() {
  const [state, setState] = useState('checking') // checking · out · denied · in
  const [me, setMe] = useState(null)
  const [reunion, setReunion] = useState(null)
  const [quarterly, setQuarterly] = useState(null)
  const [open, setOpen] = useState(false)

  async function check() {
    if (!MOCK) {
      const { data } = await supabase.auth.getSession()
      if (!data.session) return setState('out')
    }
    try {
      const o = await host('whoami')
      setMe(o.me || null)
      setReunion(o.edition || null)
      if (!MOCK) {
        const { data: ev } = await supabase.from('events').select('edition').eq('active', true).maybeSingle()
        setQuarterly(ev || null)
      }
      setState('in')
    } catch {
      setState('denied')
    }
  }

  useEffect(() => {
    check()
    if (MOCK) return
    // Only re-check on a real sign-in or sign-out; the initial session event would double the first load
    const { data: sub } = supabase.auth.onAuthStateChange(e => { if (e === 'SIGNED_IN' || e === 'SIGNED_OUT') check() })
    return () => sub.subscription.unsubscribe()
  }, [])

  async function signOut() {
    await supabase.auth.signOut()
    setState('out')
  }

  if (state === 'checking') return <div className={s.page}><div className={s.col}><p className={s.sub} style={{ textAlign: 'center', marginTop: '30vh' }}>One moment</p></div></div>
  if (state === 'out') return <div className={s.page}><Login redirect="/host" /></div>
  if (state === 'in' && (open || window.location.pathname.startsWith('/host/live'))) return <HostView />

  return (
    <div className={s.page}>
      <div className={s.col}>
        <header className={s.head}>
          <p className={s.brand}>NICE2<span>MEETYA!</span></p>
          <p className={s.sub}>Host</p>
        </header>

        {state === 'denied' ? <>
          <p className={h.lead}>This email doesn't have host access.</p>
          <button className={h.link} onClick={signOut}>Sign in with another email</button>
        </> : <>
          {me?.name && <p className={h.lead}>Welcome, {me.name}.</p>}
          <ul className={h.events}>
            <li>
              <a className={h.event} href="/host/calendar">
                <span className={h.title}>Calendar</span>
                <span className={h.what}>What is coming up and what to do about it</span>
              </a>
            </li>
            <li>
              <a className={h.event} href="/host/editions">
                <span className={h.title}>Editions</span>
                <span className={h.what}>Invitations, seats, the evening itself and what follows</span>
              </a>
            </li>
            <li>
              <a className={h.event} href="/host/people">
                <span className={h.title}>People</span>
                <span className={h.what}>Your waitlist, your regulars and the messages you send them</span>
              </a>
            </li>
            <li>
              <a className={h.event} href="/host/afterroom">
                <span className={h.title}>After-room</span>
                <span className={h.what}>Every Thursday's post, ready before the day</span>
              </a>
            </li>
            <li>
              <a className={h.event} href="/host/topics">
                <span className={h.title}>Topics</span>
                <span className={h.what}>What members want to talk about, and the poll</span>
              </a>
            </li>
            <li>
              <a className={h.event} href="/host/ix">
                <span className={h.title}>{reunion ? `${reunion.title} · ${reunion.theme}` : 'The Reunion'}</span>
                <span className={h.what}>Invites, guest list and food orders</span>
              </a>
            </li>
            <li>
              <button className={h.event} onClick={() => setOpen(true)}>
                <span className={h.title}>{quarterly?.edition || 'Quarterly edition'}</span>
                <span className={h.what}>Run the night from one console; phones and the screen follow</span>
              </button>
            </li>
          </ul>
          <button className={h.link} onClick={signOut}>Sign out</button>
        </>}
      </div>
    </div>
  )
}
