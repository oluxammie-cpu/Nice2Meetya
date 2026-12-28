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

const SONGS = [
  '2Baba · African Queen', 'P-Square · Do Me', 'Styl-Plus · Olufunmi', "D'banj · Why Me", 'Sound Sultan · Jagbajantis',
  'Lagbaja · Konko Below', 'Wande Coal · Bumper to Bumper', 'Timaya · Plantain Boy', "D'banj · Tongolo", 'P-Square · Bizzy Body',
  'Asa · Jailer', 'Faze · Originality', 'Destiny\'s Child · Say My Name', 'Usher · Yeah!', 'Beyoncé · Crazy in Love',
  'Backstreet Boys · I Want It That Way', 'Brandy and Monica · The Boy Is Mine', 'Westlife · My Love', 'Shaggy · It Wasn\'t Me',
  'Fugees · Killing Me Softly', 'Boyz II Men · End of the Road', 'Craig David · 7 Days', 'Sean Paul · Get Busy', 'Aaliyah · Try Again',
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
        'If fewer than six people are in by 5:15, jump to Dinner and play Name that tune after it.',
      ],
      links: ['playlist'],
    },
    {
      title: 'Name that tune', at: '5:15pm', mins: 40,
      phone: 'Two teams. Five seconds of a song; first team to name it scores. An extra point if your team sings the next line.',
      screen: { kind: 'words', head: 'Name that tune', sub: 'Five seconds. Name it, then sing the next line for a bonus' },
      music: 'Pause the playlist. Play each song from its own Spotify page, five seconds at a time.',
      notes: ['Split the room down the middle; alumni and guests mixed on both sides.', 'You keep score out loud. First to ten wins.'],
      list: { label: 'Songs, oldest Naija first', items: SONGS },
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
        'Same two teams as Name that tune, or swap people over if one side ran away with it.',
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
