// The door for hosts. Email sign-in; the hosts table decides who gets in, then it's straight to the calendar.
import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase.js'
import { host, MOCK } from '../reg/api.js'
import { Login } from '../reg/HostReg.jsx'
import s from '../reg/Host.module.css'
import h from './HostHome.module.css'

export default function HostHome() {
  const [state, setState] = useState('checking') // checking · out · denied · in

  async function check() {
    if (!MOCK) {
      const { data } = await supabase.auth.getSession()
      if (!data.session) return setState('out')
    }
    try {
      await host('whoami')
      window.location.replace('/host/calendar')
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
        </> : null}
      </div>
    </div>
  )
}
