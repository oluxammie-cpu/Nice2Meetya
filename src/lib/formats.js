// Run sheets. Each style of evening is a list of cues; the console plays them in order.
// One tap on Go applies everything in a cue at once: what phones show, what the screen shows,
// the round, the prompt, the vote and the timer. Notes, script and music are for the host only.
//
// Cue fields
//   title, at, mins           name, planned start, planned length
//   phone                     what guests read under "What's happening now"
//   screen                    { kind: join | words | prompt | poll | menti | commit | close, head, sub }
//   round                     table round (1-3); omitted keeps the current round
//   prompt                    pushed to phones and the screen; omitted clears it
//   poll                      our own vote: { id, kind: word | pairs | choice | story, q, items, compare }
//   read                      a story poll whose answers the host reads out, one at a time
//   moments                   talking points the host moves through: [{ m, h, q, n }]
//   menti, commit             show the Mentimeter button / the commitment card on phones
//   timer                     minutes; starts on Go
//   music, script, notes, list, links   host only

import { PHASES } from './phases.js'

const THIS_OR_THAT = [
  ['Japa', 'Stay and build'], ['Detty December', 'Quiet December'], ['Resolutions', 'No resolutions'],
  ['Side hustle', 'One big bet'], ['Voice note', 'Call me'], ['Cook at home', 'Order in'],
  ['Early workout', 'Sleep in'], ['Traffic with good music', 'No traffic, total silence'],
]

const ROUND_Q = "What did 2026 teach you that you didn't sign up to learn?"

const reunion = {
  key: 'reunion',
  name: 'The Reunion',
  cues: [
    {
      title: 'Arrival', at: '4:00pm', mins: 120, round: 1,
      poll: { id: 'y2026', kind: 'word', q: 'Your 2026 in one word' },
      phone: "Settle in, find your group and say hello. While you're at it, give us your 2026 in one word.",
      screen: { kind: 'join', head: 'Welcome to The Reunion' },
      music: "Start the playlist from Mary's Boy Child. Low.",
      notes: [
        'Before doors: set up the live room on the Reunion page, then pick your spies in Setup; one per mission.',
        'Board games out on the tables, a nod to where we started.',
        'Alumni walk their guests round; introduce first-timers to people from other editions.',
      ],
      links: ['playlist'],
    },
    {
      title: 'Welcome', at: '6:00pm', mins: 5,
      phone: "Sam is saying a few words. Phones down for a minute.",
      screen: { kind: 'words', head: 'Good evening', sub: 'The Reunion · 2026' },
      music: 'Dip under your voice.',
      script: "Good evening, everyone, and thank you for showing up; for many of us 2026 was a lot, and getting here is its own small win. If you last came when this was a game night, welcome back; tonight you'll see what an evening with us looks like now. There's no programme to sit through - eat well, meet someone new and let your hair down. I'll only interrupt you a couple more times.",
    },
    {
      title: 'Dinner', at: '6:05pm', mins: 25, round: 1, timer: 25, prompt: ROUND_Q,
      phone: 'Food is here. Eat with your group, and take the question below wherever it goes.',
      screen: { kind: 'prompt' },
      music: 'Tap Essence by Wizkid. Warm, mid-volume.',
      notes: ['All food served at once.', 'Everyone sits with their Round 1 group; each alumnus is with their guests.'],
    },
    {
      title: 'Switch seats', at: '6:30pm', mins: 20, round: 2, timer: 20, prompt: ROUND_Q,
      phone: 'Check your group above; half of each table moves now. Same question, new faces.',
      screen: { kind: 'prompt', head: 'Half of each table moves', sub: 'Your phone shows your new group' },
      music: 'Keep it warm.',
      notes: ['Give people a minute to find their new table before the timer matters.'],
    },
    {
      title: 'Spies, reveal yourselves', at: '6:50pm', mins: 10,
      phone: 'Some of you had a secret mission tonight. Time to own up.',
      screen: { kind: 'words', head: 'Spies, reveal yourselves', sub: 'Who had a mission, and did you pull it off?' },
      music: 'Up a notch.',
      notes: ['Ask who had a mission and let three or four tell theirs. Keep it moving.'],
    },
    {
      title: 'This or That', at: '7:00pm', mins: 20,
      poll: { id: 'tot', kind: 'pairs', items: THIS_OR_THAT },
      phone: 'Vote on your phone and watch the room split on the screen.',
      screen: { kind: 'poll', head: 'This or That · 2026 edition' },
      music: 'Tap Calm Down by Rema. The peak; let them sing.',
      notes: ['Tap Next question when the room has had its say. Ask a couple of people on each side to defend their pick.'],
    },
    {
      title: 'Raise a glass', at: '7:20pm', mins: 20,
      phone: "Glasses up. Toast someone in the room, or a win you're proud of.",
      screen: { kind: 'words', head: 'Raise a glass', sub: 'To someone in this room, or a win from your year' },
      music: 'Tap Ire by Adekunle Gold, then fade under each toast.',
      notes: ['You go first and keep it short; that sets the length for everyone.', 'Stop at about ten.'],
    },
    {
      title: '2027 in one word', at: '7:40pm', mins: 5,
      poll: { id: 'y2027', kind: 'word', q: 'Your 2027 in one word', compare: 'y2026' },
      phone: 'One word for the year ahead. It goes up on the screen beside your 2026.',
      screen: { kind: 'poll', head: 'The year that was, and the year ahead' },
      music: 'Tap Abusey Junction by Kokoroko. Soft from here.',
      notes: ['Let the two clouds sit on the screen for a moment; read a few words out.'],
    },
    {
      title: '2027 commitments', at: '7:45pm', mins: 15, commit: true,
      phone: 'Write your 2027 commitment below. It locks on your phone; nobody else can read it, not even us.',
      screen: { kind: 'commit' },
      music: 'Instrumentals, close to silence.',
      notes: [
        'They finish "By next December, I will have…" and confirm their phone number.',
        'Remind them to send themselves the key on WhatsApp when the page asks; that is how they open it again.',
        'Check-ins come at each quarterly edition, starting with Q1.',
      ],
    },
    {
      title: 'Closing word', at: '8:00pm', mins: 10,
      poll: { id: 'q1', kind: 'choice', q: 'What should Q1 explore?', items: ['Career moves: when to stay and when to leap', 'Money and building wealth in Lagos', 'The people we keep', 'Rest that actually works'] },
      phone: 'Before you go: tell us what Q1 should explore. Seats open on 1 March, and you hear first.',
      screen: { kind: 'poll', head: 'See you in Q1', sub: 'Seats open 1 March · you hear first' },
      music: "Silence for your words, then Cobhams' Ordinary People, softly.",
      script: "Before we let the night go, thank you. Whatever 2026 asked of you, you made it here, and that counts for something. What you wrote tonight is yours alone; we'll check in on it at each edition and you'll look back on it next December. Our first edition of 2027 comes up in the first quarter, and seats open on the 1st of March; everyone in this room hears first, so keep an eye out. Before you go, vote on what Q1 should explore. Stay as long as you like - the night is yours.",
    },
    {
      title: 'Lounge and the door', at: '8:10pm', mins: 0,
      phone: 'The night is yours. Join the after-room on WhatsApp below, and pick up your notebook and invitation at the door.',
      screen: { kind: 'close' },
      music: 'Low and easy to What a Wonderful World.',
      notes: ['Every person leaves with the notebook and the invitation card.', 'Thank people by name as they go.', 'Later tonight: Reunion page, Setup, "Add guests to the list".'],
      links: ['afterroom'],
    },
  ],
}

// 2026 in moments: checked against news reports, nothing partisan, no tragedies.
// h = the headline everyone sees, q = the question, n = background for the host only
const MOMENTS = [
  { m: 'January', h: '“Behind the Scenes” breaks the Nollywood box office record', q: 'What was the last Nollywood film you paid to see in a cinema, and was it worth it?', guess: { ask: 'How much did it make in Nigerian cinemas? Guess in millions of naira.', answer: 2000, show: 'Over ₦2 billion', unit: '₦ millions' }, n: "Funke Akindele's film opened in December 2025 and became the first Nollywood title past ₦2bn at the Nigerian box office." },
  { m: 'January', h: 'The Super Eagles take bronze at AFCON', q: 'Third place at AFCON: a win, or a disappointment?', side: ['A win', 'A disappointment'], n: 'Beat Egypt 4–2 on penalties in Casablanca on 17 January; Nwabali saved two. Nigeria scored 14 goals, the most of any team. Senegal beat Morocco in the final.' },
  { m: 'January', h: "Hilda Baci's third Guinness World Record", q: 'If you went for a world record, what would it be?', n: 'Confirmed 21 January, from her September 2025 giant pot of jollof.' },
  { m: 'January', h: 'Fela gets a Grammy for lifetime achievement', q: 'Which Nigerian artist alive today will be honoured like this in 30 years?', n: 'First African musician to receive it. In November he and Sade were inducted into the Rock & Roll Hall of Fame.' },
  { m: 'February', h: "“My Father's Shadow” wins a BAFTA", q: 'Made abroad by Nigerians, about Nigeria: is it a Nigerian film?', side: ['Yes, it is', 'No, it isn\'t'], n: 'Akinola Davies Jr. and Wale Davies won Outstanding Debut. It went on to win Best Movie among five AMVCAs, and the "is it Nigerian?" argument ran all year.' },
  { m: 'April', h: 'Four astronauts fly round the moon', q: "There's a free seat on the next one. Do you go?", side: ['I go', 'Not me'], n: 'Artemis II: the first crewed moon trip in more than 50 years, farther from Earth than anyone had been, and views of the far side. Splashdown 10 April.' },
  { m: 'April', h: 'Davido plays Coachella', q: 'Afrobeats on the biggest stages in the world: still exciting, or normal now?', side: ['Still exciting', 'Normal now'], n: 'His Coachella debut.' },
  { m: 'April', h: 'Burna Boy, Wizkid and the Obi\'s House fight', q: 'Do celebrity feuds make you listen to them more, or less?', side: ['More', 'Less'], n: "Started with a clash with DJ Tunez at Obi's House in Lagos; DJs briefly dropped Burna from their playlists. On 22 December Davido brought Burna on stage at Flytime Fest." },
  { m: 'May', h: 'Burna Boy and Shakira sing the World Cup song', q: '“Dai Dai” or “Waka Waka”?', side: ['“Dai Dai”', '“Waka Waka”'], n: 'Released 14 May. Shakira also co-headlined the first ever World Cup final halftime show.' },
  { m: 'May', h: 'Asake owns the year on Spotify', q: 'What was your most-played song of 2026? The truth, not the cool answer.', n: "His album “M$NEY” came out in May. He was Spotify Nigeria's most-streamed artiste, with seven of the ten most-streamed Nigerian tracks." },
  { m: 'July', h: 'Spain win the World Cup, Messi bows out', q: 'With Nigeria not there, who did you support, and why?', guess: { ask: 'How many fans went to World Cup matches in total? Guess in millions.', answer: 6.81, show: '6.8 million, a record', unit: 'millions' }, n: 'Spain beat Argentina 1–0 after extra time on 19 July. The Super Eagles had missed out on qualifying.' },
  { m: 'July', h: 'Phyna beats Nkechi Blessing in the ring', q: 'Would you get into a boxing ring for that?', guess: { ask: 'How much did Phyna reportedly take home? Guess in millions of naira.', answer: 50, show: '₦50 million', unit: '₦ millions' }, n: 'Celebrity boxing took off this year; Phyna reportedly took home ₦50m.' },
  { m: 'August', h: 'Peller and Jarvis get married', q: 'How many weddings did you go to this year, and which one was the best?', n: 'Traditional wedding on 1 August, white wedding on 8 August, both in Lagos. Zlatan, L.A.X and Tochi Wigwe all married later in the year.' },
  { m: 'September', h: '“Black Market” draws a record crowd to Tafawa Balewa Square', q: 'Your ideal cinema night: a crowd of thousands, or your own sofa?', guess: { ask: 'How many people watched one film together at Tafawa Balewa Square?', answer: 51000, show: 'Over 51,000', unit: 'people' }, n: "Nora Awolowo's “Black Market”, screened as a bid for the Guinness record for the largest film audience in one place." },
  { m: 'October', h: 'A thrifter from Lagos walks for Chanel in Paris', q: 'Okrika: proud thrifter, or never?', side: ['Proud thrifter', 'Never'], n: "Rachael Ojuromi, 22, walked Chanel's show at the Grand Palais after stylist Debby Fasingha's thrifted recreations of Chanel looks caught the designer's eye." },
  { m: 'November', h: 'The Flamingos win the World Cup', q: 'Did you know it was on? Why do our women keep winning more than our men?', n: 'Nigeria beat Japan 2–1 in the U-17 Women\'s World Cup final in Rabat on 7 November, the first African country to win it.' },
  { m: 'December', h: 'The grid goes down twice in a day', q: 'Have you gone solar yet?', side: ['Gone solar', 'Not yet'], n: 'Two nationwide collapses within 24 hours in December, after two in January. Homes and businesses kept moving to solar.' },
  { m: 'December', h: '“A Child Called Stay” takes over Christmas', q: 'Free on YouTube, or paid for at the cinema: where should the best Nollywood films go?', guess: { ask: 'How many YouTube views did it get in its first 48 hours? Guess in millions.', answer: 25, show: '25 million', unit: 'millions' }, n: "Bimbo Ademoye's film went up free on her YouTube channel on Christmas Day; 25 million views in 48 hours, more than double her October release. The story is about a couple and infertility, so keep the talk on the YouTube story, not the plot." },
  { m: 'December', h: '“Children of Blood and Bone” premieres in Lagos', q: 'A Hollywood world premiere at the National Theatre: sign of things to come, or a one-off?', side: ['Things to come', 'A one-off'], n: "Tomi Adeyemi's novel, directed by Gina Prince-Bythewood; premiered 8 December, in cinemas January 2027." },
]

const oneTable = {
  key: 'onetable',
  name: 'The Reunion · one table',
  cues: [
    {
      title: 'Arrival', at: '4:00pm', mins: 75, round: 1,
      poll: { id: 'story2026', kind: 'story', q: 'One true, surprising thing from your 2026 that you\'re happy to have read out. Leave your name off; the table will guess.' },
      phone: 'Settle in, pick up a game and say hello. Before dinner, send Sam one thing from your year, at the top of this page.',
      screen: { kind: 'join', head: 'Welcome to The Reunion' },
      music: "Start the playlist from Mary's Boy Child. Low.",
      notes: [
        'Ludo and Jenga in the lounge for arrivals only.',
        'Have Adegbemisola and one lively alumnus there by 3:45; three early guests in a quiet room is the weak spot.',
        'Nudge people to send their 2026 story as they arrive. The count shows on this screen.',
        'If fewer than six people are in by 5:15, jump to Dinner and do the year in moments after it.',
      ],
      links: ['playlist'],
    },
    {
      title: 'The year in moments', at: '5:15pm', mins: 40, moments: MOMENTS,
      phone: "The year that was. One moment at a time; give it a minute or two, then we move on.",
      screen: { kind: 'moment' },
      music: 'Playlist low, under the talk.',
      notes: [
        'Pick a side: everyone votes, the screen shows the split; ask one person from each side to defend it.',
        'Guess the number: everyone guesses on their phone, you tap Reveal, the screen names the closest. First pick of the notebooks at the door.',
        'The rest are straight talk. Skip any that fall flat; ten or twelve with good talk fills the time.',
      ],
    },
    {
      title: 'Welcome and dinner', at: '6:00pm', mins: 25,
      phone: 'Food is here. Sam is saying a few words first; phones down for a minute.',
      screen: { kind: 'words', head: 'Good evening', sub: 'The Reunion · 2026' },
      music: 'Dip under your voice, then Essence by Wizkid, warm.',
      script: "Good evening, everyone, and thank you for showing up; for many of us 2026 was a lot, and getting here is its own small win. If you last came when this was a game night, welcome back; tonight you'll see what an evening with us looks like now. There's no programme to sit through - eat well, meet someone new and let your hair down.",
      notes: ['All food served at once.', 'Guests sit across from whoever brought them, with someone new beside them.'],
    },
    {
      title: 'Whose 2026 was this?', at: '6:25pm', mins: 30, read: 'story2026', prompt: ROUND_Q,
      phone: 'Sam reads a story from someone at the table. Guess whose year it was; the owner owns up after the guesses.',
      screen: { kind: 'words', head: 'Whose 2026 was this?', sub: 'Guess first. The owner owns up after' },
      music: 'Low.',
      notes: ['Read each story, take three or four guesses, then let the owner own up and tell the rest.', 'When you run out, put the question on their phones to the whole table.'],
    },
    {
      title: 'Fishbowl', at: '6:55pm', mins: 30,
      phone: 'Two teams, one phone passed round. Round 1: describe it. Round 2: one word only. Round 3: act it out. Same list each round.',
      screen: { kind: 'words', head: 'Fishbowl', sub: 'Round 1 describe it · Round 2 one word · Round 3 act it out' },
      music: 'Tap Calm Down by Rema. The loudest part of the night.',
      notes: [
        'Open the Fishbowl page on one phone and hand it to the first player. It keeps the score and the 60-second turns.',
        'Split the table into two teams, alumni and guests mixed on both sides.',
      ],
      links: ['fishbowl'],
      list: { label: 'In your pocket if energy dips: This or That, by show of hands', items: THIS_OR_THAT.map(([a, b]) => `${a}  or  ${b}`) },
    },
    {
      title: 'Spies, reveal yourselves', at: '7:25pm', mins: 15,
      phone: 'Some of you had a secret mission tonight. Time to own up.',
      screen: { kind: 'words', head: 'Spies, reveal yourselves', sub: 'Who had a mission, and did you pull it off?' },
      music: 'Down a notch.',
      notes: ['One mission each tonight, so go round the whole table.'],
    },
    {
      title: 'Toasts', at: '7:40pm', mins: 15,
      phone: "One toast each: to someone at this table, or a win from your year you're proud of.",
      screen: { kind: 'words', head: 'Raise a glass', sub: 'To someone at this table, or a win from your year' },
      music: 'Tap Ire by Adekunle Gold, then fade under each toast.',
      notes: ['You go first and keep it short; that sets the length for everyone.'],
    },
    {
      title: '2027 commitments', at: '7:55pm', mins: 10, commit: true,
      phone: 'Write your 2027 commitment below. It locks on your phone; nobody else can read it, not even us.',
      screen: { kind: 'commit' },
      music: 'Tap Abusey Junction by Kokoroko. Close to silence.',
      notes: ['They finish "By next December, I will have…" and confirm their phone number.', 'Remind them to send themselves the key on WhatsApp when the page asks.'],
    },
    {
      title: 'Closing word', at: '8:05pm', mins: 5,
      phone: 'Seats for our first edition of 2027 open on 1 March, and you hear first.',
      screen: { kind: 'words', head: 'See you in Q1', sub: 'Seats open 1 March · you hear first' },
      music: "Silence for your words, then Cobhams' Ordinary People, softly.",
      script: "Before we let the night go, thank you. Whatever 2026 asked of you, you made it here, and that counts for something. What you wrote tonight is yours alone; we'll check in on it at each edition and you'll look back on it next December. Our first edition of 2027 comes up in the first quarter, and seats open on the 1st of March; everyone at this table hears first, so keep an eye out. Stay as long as you like - the night is yours.",
    },
    {
      title: 'Lounge and the door', at: '8:10pm', mins: 0,
      phone: 'The night is yours. Join the after-room on WhatsApp below, and pick up your notebook and invitation at the door.',
      screen: { kind: 'close' },
      music: 'Low and easy to What a Wonderful World.',
      notes: ['Every person leaves with the notebook and the invitation card.', 'Thank people by name as they go.', 'Later tonight: Reunion page, Setup, "Add guests to the list".'],
      links: ['afterroom'],
    },
  ],
}

// The quarterly evening as it has run so far; the existing phases become cues
const SCREEN = ['join', 'menti', 'prompt', 'prompt', 'words', 'prompt', 'words', 'words', 'close']
const ROUND = [1, 1, 2, 2, 2, 3, 3, 3, 3]
const classic = {
  key: 'classic',
  name: 'Quarterly evening',
  cues: PHASES.map((p, i) => ({
    title: p.name, phone: p.desc, round: ROUND[i], menti: i === 1,
    screen: { kind: SCREEN[i], head: SCREEN[i] === 'words' || SCREEN[i] === 'prompt' ? p.name : undefined },
    keepPrompt: true,
  })),
}

export const FORMATS = { onetable: oneTable, reunion, classic }
export const FORMAT_LIST = [oneTable, reunion, classic]

export function formatOf(event) {
  if (event?.format && FORMATS[event.format]) return FORMATS[event.format]
  return /reunion/i.test(event?.edition || '') ? oneTable : classic
}

export function cueOf(event) {
  const f = formatOf(event)
  return f.cues[Math.min(event?.current_phase || 0, f.cues.length - 1)]
}

// Everything that changes on the phones and the screen when a cue goes live
export function cuePatch(format, i, event) {
  const c = format.cues[i]
  const now = Date.now()
  return {
    format: format.key,
    current_phase: i,
    cue_started_at: new Date(now).toISOString(),
    current_round: c.round || event.current_round || 1,
    current_prompt: c.keepPrompt ? (event.current_prompt || '') : (c.prompt || ''),
    menti_active: !!c.menti,
    timer_ends_at: c.timer ? new Date(now + c.timer * 60000).toISOString() : null,
    poll_index: 0,
    reveal: false,
  }
}

// Which question a poll is on right now: This or That moves through its pairs; the others are a single question
export function pollKey(cue, event) {
  const p = cue?.poll
  if (!p) return null
  return p.kind === 'pairs' ? `${p.id}-${Math.min(event?.poll_index || 0, p.items.length - 1)}` : p.id
}
export const pollKeys = (cue, event) => { const k = pollKey(cue, event); return k ? [k, ...(cue.poll.compare ? [cue.poll.compare] : [])] : [] }
export const cap = w => w ? w[0].toUpperCase() + w.slice(1) : w

export const momentKey = k => `mom-${k}`
// Guesses are stored as "number|Name"; the closest wins
export function closest(counts = {}, answer) {
  const all = Object.keys(counts).map(k => { const [v, ...n] = k.split('|'); return { v: Number(v), name: n.join('|') } }).filter(x => Number.isFinite(x.v))
  if (!all.length) return null
  const best = Math.min(...all.map(x => Math.abs(x.v - answer)))
  return { v: all.find(x => Math.abs(x.v - answer) === best).v, names: all.filter(x => Math.abs(x.v - answer) === best).map(x => cap(x.name)), n: all.length }
}
export const fmtNum = v => Number(v).toLocaleString('en-GB', { maximumFractionDigits: 2 })
