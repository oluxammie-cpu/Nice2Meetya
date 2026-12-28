import { useState, useEffect } from 'react'
import Nav from './components/Nav.jsx'
import PublicView from './components/PublicView.jsx'
import GateView from './components/GateView.jsx'
import GuestView from './components/GuestView.jsx'
import { supabase } from './lib/supabase.js'

const SESSION_KEY = 'n2my_session'

function getSession() {
  try { return JSON.parse(sessionStorage.getItem(SESSION_KEY) || '{}') }
  catch { return {} }
}

export default function App() {
  const session                 = getSession()
  const [view, setView]         = useState(session.view === 'guest' ? 'guest' : 'public')
  const [gateMode, setGateMode] = useState('guest')

  // Scanning the QR on the screen brings the code with it, so guests skip typing it
  useEffect(() => {
    const code = new URLSearchParams(window.location.search).get('code')
    if (!code) return
    window.history.replaceState(null, '', '/')
    supabase.rpc('check_guest_code', { code: code.toUpperCase() }).then(({ data: ok }) => {
      if (!ok) return goGate('guest')
      sessionStorage.setItem('n2my_guest_code', code.toUpperCase())
      onSuccess('guest')
    })
  }, []) // eslint-disable-line

  function persist(v) {
    if (v === 'guest') {
      sessionStorage.setItem(SESSION_KEY, JSON.stringify({ view: v }))
    } else {
      sessionStorage.removeItem(SESSION_KEY)
    }
  }

  function goGate(mode) {
    setGateMode(mode)
    setView('gate')
    sessionStorage.removeItem(SESSION_KEY)
  }

  function goPublic() {
    sessionStorage.removeItem(SESSION_KEY)
    setView('public')
  }

  function onSuccess(v) {
    persist(v)
    setView(v)
  }

  return (
    <>
      <Nav view={view} goGate={goGate} goPublic={goPublic} />
      {view === 'public' && <PublicView goGate={goGate} />}
      {view === 'gate'   && <GateView mode={gateMode} setMode={setGateMode} onSuccess={onSuccess} />}
      {view === 'guest'  && <GuestView goGate={goGate} />}
    </>
  )
}
