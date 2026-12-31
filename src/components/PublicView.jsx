import { useEffect, useRef, useState } from 'react'
import { ask } from '../editions/api.js'
import { longDate } from '../../supabase/functions/_shared/terms.ts'

const EVENING = [
  { name: 'Come in and play', desc: "Games start as soon as the first person gets in, so you won't be standing around holding a drink." },
  { name: 'Sit with new people', desc: 'We start you off at a small table with a question to talk about. After a while you move to another table and meet more people.' },
  { name: 'Eat together', desc: 'Dinner is included in your seat, and nobody will chase you out afterwards.' },
  { name: 'Keep in touch', desc: "You'll find the people you sat with on your own page, as long as they're happy to be found, and we keep talking on WhatsApp till the next one." },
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
// In their own words; only shortened, never reworded. No names until each person has agreed.
const SAID = [
  ['I really did enjoy myself. Had a swell time, been ages I had this quality fun and experience.', 'An HR manager'],
  ['It was sooo refreshing, thanks for having me.', 'A doctor'],
  ['It was very relaxing for me.', 'Works in sales'],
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
            <p>Since June 2022, we've been filling a small room in Lagos with good food, games and people you probably wouldn't have met on your own.</p>
            <p>Some of them run companies. Some are well on their way, and a few are simply the best company you'll have all month.</p>
            <p>The room fills up mostly through referrals, because great people often know other great people. But don't worry if you don't know any of our regulars yet; by dinner you'll be talking like old friends.</p>
          </div>
        </div>
      </section>

      <section className={styles.said} aria-label="From people who came">
        {SAID.map(([words, who]) => <figure key={who}><blockquote>“{words}”</blockquote><figcaption>{who}</figcaption></figure>)}
      </section>

      <section className={styles.taste}>
        <p className={styles.small}>Something we might ask you</p>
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
        <h2 className={styles.flowHeading}>What's in it for you</h2>
        <p>You'll meet people outside your usual circle and you never know where it goes. It could be a client, someone to advise you on that thing you've been putting off, or the contact you've been looking for since last year.</p>
        <p>And if all you get is a good time with good people, that's fine too.</p>
        <a className="btn btn-gold" style={{ textDecoration: 'none' }} href="/join">Ask for a seat</a>
      </section>

      <section className={styles.section}>
        <h2 className={styles.flowHeading}>Good to know</h2>
        <dl className={styles.know}>
          <div><dt>Getting in</dt><dd>If a friend of yours has attended before, ask them to invite you. If not, ask us for a seat and the convener will call you for a quick chat.</dd></div>
          <div><dt>The next evening</dt><dd>{next ? `${longDate(next.date)}${next.theme ? `. The theme is ${next.theme}` : ''}.` : "Ask for a seat and we'll let you know before seats open."}</dd></div>
          <div><dt>Dinner</dt><dd>It's included, and you'll see the menu before you pay.</dd></div>
          <div><dt>The price</dt><dd>It's on your invitation, and you don't have to pay it all at once.</dd></div>
        </dl>
      </section>

      <div className={styles.communityBand}>
        <h2 className={styles.communityHeadline}>COME AND SEE<br /><span>FOR YOURSELF</span></h2>
        <p className={styles.communitySub}>We have four evenings in 2027, each with its own theme.</p>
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
