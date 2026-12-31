import { useEffect, useRef, useState } from 'react'
import { ask } from '../editions/api.js'
import { longDate } from '../../supabase/functions/_shared/terms.ts'

const EVENING = [
  { name: 'Arrive',        desc: 'The room is already chosen. You only have to walk in.' },
  { name: 'Rounds',        desc: 'Structured conversations with people you would not have met otherwise. We move you; you bring yourself.' },
  { name: 'Dinner',        desc: 'Everybody eats together, and dinner comes with your seat.' },
  { name: 'The Afterroom', desc: "The conversation starts at the event. It doesn't end there." },
]
import styles from './PublicView.module.css'

export default function PublicView() {
  const bokehRef = useRef(null), [next, setNext] = useState(null)
  useEffect(() => { ask('next').then(r => setNext(r.next)).catch(() => {}) }, []) // nothing to show is fine

  useEffect(() => {
    const c = bokehRef.current
    if (!c) return
    const colors = ['rgba(201,168,76,0.3)','rgba(240,208,128,0.2)','rgba(201,168,76,0.18)']
    for (let i = 0; i < 16; i++) {
      const b = document.createElement('div')
      const size = Math.random() * 60 + 12
      b.style.cssText = `
        position:absolute;border-radius:50%;pointer-events:none;
        width:${size}px;height:${size}px;
        left:${Math.random()*100}%;top:${Math.random()*100}%;
        background:${colors[Math.floor(Math.random()*colors.length)]};
        filter:blur(${size*0.4}px);
        animation:bokeh ${6+Math.random()*8}s ${-Math.random()*10}s linear infinite;
      `
      c.appendChild(b)
    }
  }, [])

  return (
    <div className={styles.page}>
      <style>{`
        @keyframes bokeh {
          0%   { transform:translateY(0) scale(1); opacity:0; }
          10%  { opacity:1; }
          90%  { opacity:0.5; }
          100% { transform:translateY(-120px) scale(1.3); opacity:0; }
        }
      `}</style>

      {/* HERO */}
      <section className={styles.hero}>
        <div className={styles.heroBg} />
        <div ref={bokehRef} className={styles.bokehLayer} />

        <p className={`${styles.presenter} fade-up`}>Maison des Nobles presents</p>
        <h1 className={`${styles.wordmark} fade-up delay-1`}>
          NICE2<span>MEETYA!</span>
        </h1>
        <p className={`${styles.tagline} fade-up delay-2`}>
          A curated evening for people worth meeting.
        </p>
        {next && <p className={styles.count}>{next.days > 0 ? <><b>{next.days}</b> {next.days === 1 ? 'day' : 'days'} to {next.theme || longDate(next.date)}</> : `${next.theme || 'We meet'} tonight`}</p>}
        <div className={`${styles.ctaRow} fade-up delay-3`}>
          <a className="btn btn-gold" style={{ textDecoration: 'none' }} href="/join">Ask for a seat</a>
          <button className="btn btn-ghost" onClick={() => {
            document.getElementById('about')?.scrollIntoView({ behavior: 'smooth' })
          }}>
            The Experience
          </button>
        </div>
        <div className={styles.scrollLine} />
      </section>

      {/* ABOUT */}
      <section className={styles.section} id="about">
        <div className={styles.aboutGrid}>
          <div>
            <p className="eyebrow">The Experience</p>
            <h2 className={styles.aboutHeadline}>
              A good evening out,<br />
              <em>with people you'll want to see again.</em>
            </h2>
          </div>
          <div className={styles.aboutBody}>
            <p>Some of our people run companies. Some are well on their way, and a few are simply the best company you'll have all month.</p>
            <p>Every detail is designed: who sits where, when you move, what you are asked. You do not have to work the room. You only have to show up.</p>
            <p>You leave having met people you will call again.</p>
          </div>
        </div>
      </section>

      <div className={styles.sectionInner}>
        <div className="ornament"><hr /><span className="ornament-sym">✦</span><hr /></div>
      </div>

      {/* FLOW */}
      <section className={styles.section}>
        <h2 className={styles.flowHeading}>How the evening unfolds</h2>
        <div className={styles.flowGrid}>
          {EVENING.map((p, i) => (
            <div key={i} className={styles.flowStep}>
              <div className={styles.flowNum}>0{i + 1}</div>
              <div className={styles.flowTitle}>{p.name}</div>
              <p className={styles.flowDesc}>{p.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* COMMUNITY */}
      <div className={styles.communityBand}>
        <h2 className={styles.communityHeadline}>
          AT THE TABLE<br />
          <span>IN 2027</span>
        </h2>
        <p className={styles.communitySub}>Four evenings in Lagos, each with its own theme.</p>
        <div className={styles.badgeRow}>
          {['Lagos', 'Dinner included', 'By invitation'].map(b => (
            <span key={b} className={styles.badge}>{b}</span>
          ))}
        </div>
        <p className={styles.communitySub} style={{ marginTop: '24px', marginBottom: 0 }}>
          Most people come through someone already in the room. If you don't know anyone yet, ask us.
        </p>
      </div>

      <footer className={styles.footer}>
        <span className={styles.footerBrand}>Maison des Nobles</span>
        <a className={styles.footerCopy} style={{ textDecoration: 'none', padding: '12px 0' }} href="/host">Host sign-in</a>
        <span className={styles.footerCopy}>Nice2Meetya! © {new Date().getFullYear()}</span>
      </footer>
    </div>
  )
}
