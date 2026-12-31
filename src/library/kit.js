// What an evening takes from a theme. Loyalty is written here because practice evenings run on it; the bank picks it up.
// These suit any theme
export const SPIES = [
  { title: 'The Untold Story', brief: "Discover something about one person tonight that they have never posted on social media and probably never will. Don't ask directly; let it come up naturally." },
  { title: 'The Plot Twist', brief: 'Find one person whose current life looks nothing like what they planned 10 years ago. Find out what changed. The best discoveries come through listening, not asking.' },
  { title: 'The Best Mistake', brief: "Discover one person's best mistake: the thing that went wrong and turned out to be exactly right. People love talking about this. Give them the space." },
]
export const kitOf = t => ({ first: t.prompts.openers[0], second: t.prompts.deep[0], word: t.one || '', pairs: t.pairs, spies: t.spies || SPIES })

export const LOYALTY = {
  word: "Loyalty", about: "Who do you owe, and until when?", one: "Who has your loyalty, in one word?",
  pairs: [["Blood","Chosen"],["Stay","Leave"],["Keep the peace","Keep your word"],["Tell them","Protect them"],["Forgive","Remember"],["The person","The place"],["Say it to their face","Say it to nobody"]],
  ask: "Have you ever stayed somewhere longer than you should have because you felt you owed someone?",
  spies: [
    { title: "The Long Stayer", brief: "Find someone who stayed in a job, a friendship or a city longer than they should have. Find out what kept them there. Don't ask straight out; let it come up." },
    { title: "Day One", brief: "Find the person in this room with the oldest friendship. Find out what nearly ended it." },
    { title: "The Unpaid Debt", brief: "Find someone who still feels they owe a person who has long forgotten. Find out what that person did for them." },
  ],
  prompts: {
    openers: ["Who has been in your corner the longest, and how did they get there?","What brand, shop or artisan have you refused to leave, even when they annoy you?","Who would you still pick up for at 2 a.m.?"],
    deep: ["Have you ever stayed somewhere longer than you should have because you felt you owed someone?","Who did you have to disappoint to do what was right for you?","When did somebody's loyalty to you cost them something?"],
    perspective: ["Should family get a chance that a friend wouldn't?","Does an employer deserve loyalty, or only good work?","If your friend is wrong in public, do you back them there and correct them later?"],
    reflective: ["Who are you loyal to out of habit?","Is there someone who thinks you left them, when you only outgrew the place?"],
    closing: ["Who deserves a call from you this week, just to say thank you?"],
  },
}
