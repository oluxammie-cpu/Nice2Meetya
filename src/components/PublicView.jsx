import { useEffect, useRef, useState } from 'react'
import { ask } from '../editions/api.js'
import { longDate } from '../../supabase/functions/_shared/terms.ts'

const EVENING = [
  { name: 'Come in and play', desc: "The games start with the first arrival, so there's no standing by the wall holding a drink." },
  { name: 'Sit with new people', desc: 'Small tables and one good question. Later you change tables and meet a few more.' },
  { name: 'Eat together', desc: 'Dinner comes with your seat, and you can stay as long as you like after it.' },
  { name: 'Keep in touch', desc: 'You get a list of the people you sat with who said yes to it, and our WhatsApp group keeps the conversation going till the next one.' },
]
// From Sam's own themes
const ASKED = [
  "What's something about your life right now that surprised even you?",
  "What's the most valuable thing you've inherited that isn't money?",
  'Is starting over brave, or is staying and fixing it braver?',
  "What's a disagreement that changed how you think?",
  'What would your second act look like if no one had an opinion about it?',
  'When did you last feel like you had everything you needed?',
]
// Guests' own words, exactly as they wrote them; add only with their permission
const SAID = [
  { words: 'It was sooo refreshing, thanks for having me.', name: 'Abiola', work: 'Consultant Radiologist' },
  { words: 'It was so refreshing; thanks for having me.', name: 'Evelyn', work: 'Performance Products Sales' },
]
// In their own words; only shortened, never reworded
const SAID = [
  ['I really did enjoy myself. Had a swell time, been ages I had this quality fun and experience.', 'Anaze', 'HR Manager'],
  ['It was sooo refreshing, thanks for having me.', 'Abiola', 'Consultant Radiologist'],
  ['It was very relaxing for me.', 'Evelyn', 'Performance Products Sales'],
]
const HOME = [
  "A friend you'd never have met at work",
  'A second opinion you can trust',
  'Someone who knows just the person you need',
  'Your next client, or the one after',
  "A question you'll still be thinking about on Tuesday",
]
import styles from './PublicView.module.css'

export default function PublicView() {
  const bokehRef = useRef(null), [next, setNext] = useState(null), [q, setQ] = useState(0)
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
    <main className={styles.page}>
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
            What to expect
          </button>
        </div>
        <div className={styles.scrollLine} />
      </section>

      <section className={styles.section} id="about">
        <div className={styles.aboutGrid}>
          <h2 className={styles.aboutHeadline}>A great evening out, <em>with people you'll want to see again.</em></h2>
          <div className={styles.aboutBody}>
            <p>Four times a year in Lagos, we fill a small room with good food, games and people you probably wouldn't have met on your own.</p>
            <p>Some of them run companies. Some are well on their way, and a few are simply the best company you'll have all month.</p>
            <p>Come on your own if you like; we'll introduce you.</p>
          </div>
        </div>
      </section>

      <section className={styles.said} aria-label="From people who came">
        {SAID.map(([words, name, work]) => <figure key={name}><blockquote>“{words}”</blockquote><figcaption><b>{name}</b>{work}</figcaption></figure>)}
      </section>

      <section className={styles.taste}>
        <p className={styles.small}>A question from our tables</p>
        <p key={q} className={styles.asked} aria-live="polite">{ASKED[q]}</p>
        <button className="btn btn-ghost" onClick={() => setQ((q + 1) % ASKED.length)}>Ask me another</button>
      </section>

      <section className={styles.section}>
        <h2 className={styles.flowHeading}>How the evening goes</h2>
        <div className={styles.flowGrid}>
          {EVENING.map((p, i) => (
            <div key={i} className={styles.flowStep}>
              <div className={styles.flowNum}>{i + 1}</div>
              <h3 className={styles.flowTitle}>{p.name}</h3>
              <p className={styles.flowDesc}>{p.desc}</p>
            </div>
          ))}
        </div>
      </section>

      <section className={styles.home}>
        <h2 className={styles.flowHeading}>What you could go home with</h2>
        <ul>{HOME.map(x => <li key={x}>{x}</li>)}</ul>
        <a className="btn btn-gold" style={{ textDecoration: 'none' }} href="/join">Ask for a seat</a>
      </section>

      <section className={styles.said}>
        <h2 className={styles.flowHeading}>From people who came</h2>
        <div>{SAID.map(x => <figure key={x.name}><blockquote>“{x.words}”</blockquote><figcaption><b>{x.name}</b>{x.work}</figcaption></figure>)}</div>
      </section>

      <section className={styles.section}>
        <h2 className={styles.flowHeading}>Good to know</h2>
        <dl className={styles.know}>
          <div><dt>Getting in</dt><dd>Someone who has been before can invite you, or you can ask us for a seat. If it's your first time, Sam calls you for a quick chat.</dd></div>
          <div><dt>The next evening</dt><dd>{next ? `${longDate(next.date)}${next.theme ? `. The theme is ${next.theme}` : ''}.` : "Ask for a seat and you'll hear from us before seats open."}</dd></div>
          <div><dt>Dinner</dt><dd>It's included, and you see the menu before you pay.</dd></div>
          <div><dt>The price</dt><dd>It's on your invitation, and you can pay bit by bit.</dd></div>
        </dl>
      </section>

      <div className={styles.communityBand}>
        <h2 className={styles.communityHeadline}>COME AND<br /><span>MEET THEM</span></h2>
        <p className={styles.communitySub}>Four evenings in 2027, each with its own theme.</p>
        <a className="btn btn-gold" style={{ textDecoration: 'none' }} href="/join">Ask for a seat</a>
      </div>

      <footer className={styles.footer}>
        <span className={styles.footerBrand}>Maison des Nobles</span>
        <a className={styles.footerCopy} style={{ textDecoration: 'none', padding: '12px 0' }} href="/host">Host sign-in</a>
        <span className={styles.footerCopy}>Nice2Meetya! © {new Date().getFullYear()}</span>
      </footer>
    </main>
  )
}
