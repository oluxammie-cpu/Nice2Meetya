import { useState } from 'react'
import { supabase } from '../lib/supabase.js'
import styles from './GateView.module.css'

export default function GateView({ mode, setMode, onSuccess }) {
  const [code, setCode]   = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const isGuest = true // hosts sign in at /host

  async function submit() {
    if (!code.trim()) return
    setLoading(true)
    setError('')

    try {
      // The code is checked on the server; the browser never sees it
      const input = code.trim().toUpperCase()
      const { data: ok, error: dbErr } = await supabase.rpc('check_guest_code', { code: input })

      if (dbErr) {
        setError('No active event found. Ask your host.')
        setLoading(false)
        return
      }

      if (ok) {
        sessionStorage.setItem('n2my_guest_code', input)
        onSuccess('guest')
      } else {
        setError('Wrong code. Try again or ask your host.')
        setCode('')
      }
    } catch {
      setError('Connection error. Check your internet.')
    }
    setLoading(false)
  }

  return (
    <div className={styles.wrap}>
      <div className={styles.box}>
        <div className={styles.wordmark}>
          NICE2<span>MEETYA!</span>
        </div>
        <p className={styles.sub}>
          {isGuest ? "Tonight's Access Code" : 'Host Login'}
        </p>

        <p className={styles.label}>
          {isGuest ? 'Enter the code from your host' : 'Enter host password'}
        </p>

        <input
          className={`${styles.codeInput} ${error ? styles.shake : ''}`}
          value={code}
          onChange={e => setCode(e.target.value.toUpperCase())}
          onKeyDown={e => e.key === 'Enter' && submit()}
          placeholder="••••"
          maxLength={12}
          autoComplete="off"
          autoFocus
        />

        <button
          className={`btn btn-gold ${styles.enterBtn}`}
          onClick={submit}
          disabled={loading}
        >
          {loading ? 'Checking…' : 'Enter'}
        </button>

        {error && <p className={styles.error}>{error}</p>}

      </div>
    </div>
  )
}
