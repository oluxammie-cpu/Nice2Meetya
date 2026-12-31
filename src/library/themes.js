// Sam's themes, from his planning system: what each is about, its This or That pairs and its questions.
// Choosing one fills in an evening; everything can be changed there afterwards.
const ENOUGH = [
  { title: 'The Quiet Win', brief: "Find one person who has quietly achieved something they've never announced publicly. Find out what it is and why they kept it to themselves. The best things are rarely the loudest." },
  { title: 'The Plot Twist', brief: "Find one person whose current life looks nothing like what they planned 10 years ago. Find out what changed, and whether they'd go back. The best discoveries come through listening, not asking." },
  { title: 'The Slow Burn', brief: "Find one person who is currently doing less than they're capable of, on purpose. Find out what they're protecting. It's never what you expect." },
  { title: 'The Point of No Return', brief: 'Find one person who changed direction completely and never looked back. Find out what the moment of decision felt like. Was it clarity or was it fear?' },
  { title: 'The Full Tank', brief: "Find one person who has everything they said they wanted, and find out if it's enough. Don't ask them directly. Just listen carefully when they talk about what's next." },
]
// These suit any theme
export const SPIES = [
  { title: 'The Untold Story', brief: "Discover something about one person tonight that they have never posted on social media and probably never will. Don't ask directly; let it come up naturally." },
  { title: 'The Plot Twist', brief: 'Find one person whose current life looks nothing like what they planned 10 years ago. Find out what changed. The best discoveries come through listening, not asking.' },
  { title: 'The Best Mistake', brief: "Discover one person's best mistake: the thing that went wrong and turned out to be exactly right. People love talking about this. Give them the space." },
]
export const KINDS = { openers: 'To open', deep: 'To go deeper', perspective: 'To see it differently', reflective: 'To reflect', closing: 'To close' }
export const THEMES = [
  {
    word: "Enough", about: "An evening for people who keep going. The question is why.",
    pairs: [["More","Enough"],["Push harder","Let it be"],["Restless","Content"],["Build more","Protect what's yours"],["Prove it","Know it"]],
    ask: "What would you stop doing if you genuinely believed you'd already done enough?",
    prompts: {
      openers: ["What does a day where you did enough actually look like?","When did you last feel like you had everything you needed?","What's something you've been chasing that you haven't stopped to question?"],
      deep: ["What would you stop doing if you genuinely believed you'd already done enough?","Is the version of success you're working toward actually yours — or did someone else define it for you?","What's the cost of never feeling like enough — and who's paying it?"],
      perspective: ["Is ambition a virtue or an inability to be satisfied?","Do you think the most driven people you know are happy?","What's the difference between contentment and settling — and who decides?"],
      reflective: ["What's something you've already done that you haven't given yourself credit for?","If you stopped right now — no more building, no more growing — what would you have?","What does 'enough' mean to the people who love you, versus what it means to you?"],
      closing: ["What are you going to stop waiting for permission to call enough?","What did tonight remind you that you already have?"],
    },
  },
  {
    word: "The Second Act", about: "For people who know the first chapter wasn't the whole story.",
    pairs: [["Reinvent","Double down"],["Let it go","Honour it"],["Start over","Build on it"],["Who you were","Who you're becoming"],["Burn it down","Renovate"]],
    ask: "What did you have to lose before you could become who you are now?",
    prompts: {
      openers: ["What's something about your life right now that surprised even you?","What chapter are you actually in — and does it have a name yet?","What's the most significant thing you've changed your mind about in the last five years?"],
      deep: ["What did you have to lose before you could become who you are now?","Is there a version of you that you left behind that you sometimes miss?","What's a second act you're considering that you haven't told anyone about yet?"],
      perspective: ["Do you think people fundamentally change — or do they just get better at being themselves?","Is starting over brave or is staying and fixing it braver?","What does Lagos do to people's second acts — does it help or hinder reinvention?"],
      reflective: ["What's the story you tell about yourself that might need updating?","Who in your life knew the first version of you — and do they see the second one clearly?","What would your second act look like if no one had an opinion about it?"],
      closing: ["What permission did you give yourself tonight that you hadn't before?","What's one thing you're ready to call the beginning of something?"],
    },
  },
  {
    word: "Friction", about: "Not everything that slows you down is in your way.",
    pairs: [["Push through","Sit with it"],["Smooth it out","Leave it rough"],["Avoid conflict","Seek it"],["Fast and imperfect","Slow and right"],["Remove it","Become it"]],
    ask: "What's the friction in your life right now that you keep trying to eliminate — but maybe shouldn't?",
    prompts: {
      openers: ["What's something that slowed you down that turned out to be important?","What's the most useful piece of resistance you've ever encountered?","What's a disagreement that changed how you think?"],
      deep: ["What's the friction in your life right now that you keep trying to eliminate but maybe shouldn't?","Who in your life tells you the truth — and how do you feel about it?","What's something you've been avoiding that's been trying to teach you something?"],
      perspective: ["Is the path of least resistance ever the right path?","What does Lagos teach you about friction that nowhere else could?","Do you think comfort makes people sharper or softer?"],
      reflective: ["What's a relationship defined by friction that you value precisely because of it?","What are you in resistance with right now — and do you know why?","What would go wrong if everything in your life suddenly got easy?"],
      closing: ["What's one thing you're going to stop smoothing over?","What did tonight push against in you — and was that a good thing?"],
    },
  },
  {
    word: "Inheritance", about: "What did you receive? What are you passing on?",
    pairs: [["Carry it forward","Put it down"],["Build on it","Start from scratch"],["Theirs","Your own"],["Protect it","Redefine it"],["Given","Earned"]],
    ask: "What do you want to be the beginning of?",
    prompts: {
      openers: ["What's something you do that you learned from watching someone in your family?","What's the most valuable thing you've inherited — that isn't money?","What's a value you grew up with that you've kept — and one you've discarded?"],
      deep: ["What did the people who raised you get wrong that you're still correcting for?","What are you passing on right now — to a team, a child, a mentee — that you haven't examined closely enough?","What's something in your family's story that explains something about you that people don't understand?"],
      perspective: ["Is generational wealth more about money or mindset?","Do you think first-generation success is harder to sustain than it is to achieve?","What does Lagos inherit from its own past — and is it making peace with it?"],
      reflective: ["What's something you've had to unlearn that took longer than it should have?","Who in your lineage do you think about when things get hard?","What do you want to be the beginning of?"],
      closing: ["What are you going to be more intentional about passing on?","What did tonight help you see about where you come from?"],
    },
  },
  {
    word: "Momentum", about: "Moving is not the same as going somewhere.",
    pairs: [["Slow and deliberate","Fast and responsive"],["Keep going","Recalibrate"],["Inertia is the enemy","Rest is the work"],["Follow the energy","Choose the direction"],["Move first","Think first"]],
    ask: "What are you in motion on right now that deserves a pause?",
    prompts: {
      openers: ["What's something you've kept going on for so long you've forgotten why you started?","What's the most intentional thing you've done in the last six months?","When you're in flow — really in it — what does that feel like?"],
      deep: ["What are you moving toward right now — and is it what you actually want?","What's something you stopped that you thought would feel like failure but actually felt like relief?","What's the difference between your productive days and your merely busy ones?"],
      perspective: ["Is it possible to have too much momentum — to be moving too fast to change direction?","Do you think hustle culture has done more damage than good to your generation?","What's the most overrated productivity advice you've ever received?"],
      reflective: ["What are you in motion on right now that deserves a pause?","When did you last stop long enough to ask if the direction was right?","What would you do with a month of no momentum — no pressure, no forward motion?"],
      closing: ["What are you going to slow down enough to actually feel?","What did tonight give you permission to stop?"],
    },
  },
  {
    word: "Visibility", about: "Who sees the real work? Who sees the real you?",
    pairs: [["Be seen","Do the work"],["Build in public","Build in private"],["Own the room","Own the outcome"],["Strategy","Vulnerability"],["Be known","Be understood"]],
    ask: "What are you protecting by staying invisible in a particular area of your life?",
    prompts: {
      openers: ["Who in your life sees you most accurately — and do they know that?","What's something you do well that almost no one knows about?","What's the gap between how you present yourself and how you actually are?"],
      deep: ["What would people see if they could watch you work for a week with no performance involved?","Is there a version of you that you've hidden so long you've forgotten it's there?","What's something you've made yourself smaller to avoid being seen doing?"],
      perspective: ["In Lagos, is visibility a career asset or a liability — or both?","Do you think the people who shout loudest are usually the ones doing the most?","What's the cost of being misread — and how much energy do you spend managing it?"],
      reflective: ["What would change if the right people could see what you actually do?","What are you protecting by staying invisible in a particular area of your life?","Who do you wish saw you differently — and what would it take?"],
      closing: ["What are you ready to stop hiding?","What did tonight make visible for you that you hadn't named before?"],
    },
  },
  {
    word: "The Cost", about: "You've been paying. Have you been counting?",
    pairs: [["Worth it","Not sure yet"],["Pay now","Pay later"],["Worth it","Too high"],["Count it first","Learn as you go"],["It's noble","It's a warning sign"]],
    ask: "What are you paying for right now that you haven't decided is worth it yet?",
    prompts: {
      openers: ["What's something you've paid for that was absolutely worth it?","What's a cost you didn't see coming that changed how you make decisions?","What's the most expensive lesson you've learned — in any currency?"],
      deep: ["What has your ambition cost someone else — and have you ever said that out loud?","What's something you're paying for right now that you haven't decided is worth it yet?","What would you take back if you could — knowing what you know now?"],
      perspective: ["Do you think most successful people know what their success actually cost?","Is sacrifice noble — or is it just what we call avoidable loss in retrospect?","What's the most underrated cost of building something in Nigeria?"],
      reflective: ["What's a relationship that paid the price for something you were building?","What are you paying right now that you haven't put a name to?","If someone audited your last five years — what would the ledger show?"],
      closing: ["What are you going to stop paying for?","What did tonight make you want to account for more carefully?"],
    },
  },
  {
    word: "Permission", about: "Who gave it to you? Who are you still waiting on?",
    pairs: [["Ask permission","Ask forgiveness"],["Earned it","Took it"],["Wait for it","Be the sign"],["Validate yourself","Need the validation"],["Break it","Rewrite it"]],
    ask: "What are you still waiting for permission to do — and from whom?",
    prompts: {
      openers: ["What's something you did without anyone's permission that you're glad you did?","Who was the first person to tell you that you could?","What's a door you opened for yourself that you thought needed a key?"],
      deep: ["What are you still waiting for permission to do — and from whom?","What's something you've been doing by someone else's rules that you haven't examined recently?","Is there a version of your life you've been postponing until conditions are right?"],
      perspective: ["Do you think women and men navigate permission differently in Nigerian professional spaces?","Is asking for permission a sign of wisdom or a sign of fear?","What does it cost a society when its most capable people wait to be told they're ready?"],
      reflective: ["What would you do this year if you stopped waiting for the right moment?","Who in your life has given you permission you didn't know you needed?","What are you the gatekeeper of — and are you being too careful with the gate?"],
      closing: ["What are you going to do without waiting for permission?","What did tonight give you that you didn't come in with?"],
    },
  },
  {
    word: "Stillness", about: "Not everything worth doing makes noise.",
    pairs: [["Always moving","Know when to stop"],["Rest is earned","Rest is required"],["Productive","Avoidance"],["Strength","Stagnation"],["Do less","Do it differently"]],
    ask: "What are you doing at full speed that deserves more care?",
    prompts: {
      openers: ["When did you last sit with nothing to do and not reach for your phone?","What does rest actually look like for you — and when did you last have it?","What's something you've only ever thought about in quiet moments?"],
      deep: ["What are you afraid you'd have to face if things slowed down?","What's the noise in your life that you've mistaken for progress?","What would you hear if you got still enough to listen to yourself?"],
      perspective: ["Is busyness a status symbol in Lagos — and what is that costing us?","Do you think the most effective people you admire are actually as busy as they appear?","What's the difference between stillness and giving up?"],
      reflective: ["What are you doing at full speed that deserves more care?","What would you do differently if you moved at half the pace for the next six months?","What's a version of success that looks quieter than the one you're chasing?"],
      closing: ["What are you going to slow down enough to actually feel?","What did tonight give you permission to put down?"],
    },
  },
  {
    word: "Appetite", about: "What are you hungry for? And is it feeding you?",
    pairs: [["Want more","Want better"],["Feed it","Examine it"],["Satisfied","Still looking"],["It's fuel","It's noise"],["Know it","Figure it out"]],
    ask: "What's an appetite you have that you've been embarrassed to admit?",
    prompts: {
      openers: ["What are you most hungry for right now — that isn't on a menu?","What's something you wanted badly five years ago that you no longer want?","What do you find yourself making room for no matter how full the week is?"],
      deep: ["What's an appetite you have that you've been embarrassed to admit?","Is the thing you're working toward something you actually want — or something you've convinced yourself to want?","What's the difference between your hunger and your fear — and can you tell them apart?"],
      perspective: ["Does Lagos feed people's appetites or exhaust them?","Is wanting more always a good thing — or does it depend on what you do with it?","What's the most dangerous appetite a person in your position can have?"],
      reflective: ["What are you feeding that isn't serving you?","What's something you've been starving that deserves more?","What does your truest, most unguarded self want — that you rarely say out loud?"],
      closing: ["What are you going to feed more deliberately?","What did tonight make you want?"],
    },
  },
  {
    word: "Proof", about: "Who are you still trying to prove something to?",
    pairs: [["Prove it","Know it"],["External","Internal"],["Show your work","Let results speak"],["Earn it","Command it"],["Still proving","Done proving"]],
    ask: "What would you stop doing if you no longer needed to prove anything to anyone?",
    prompts: {
      openers: ["What's the most important thing you've ever had to prove — and to whom?","When did you last do something purely for yourself with no audience in mind?","What's something you've achieved that changed how someone saw you?"],
      deep: ["Who are you still trying to prove something to — and do they even know it?","What would you stop doing if you no longer needed to prove anything to anyone?","Is there someone from your past whose opinion still shapes your decisions today?"],
      perspective: ["Is the need to prove yourself a driver or a distortion?","What does the Nigerian 'hustle' narrative do to people's relationship with proof and validation?","At what point does proving yourself become performing yourself?"],
      reflective: ["What have you achieved that you still don't fully own?","What's something you've been building for an audience that no longer exists?","What would change if you decided, tonight, that you'd already proved it?"],
      closing: ["What are you going to stop needing to prove?","What did tonight prove to you about yourself?"],
    },
  },
  {
    word: "Ground", about: "What are you standing on?",
    pairs: [["Rooted","Adaptable"],["Hold the line","Know when to move"],["What grounds","What lifts"],["Build solid","Build fast"],["Stay","Go"]],
    ask: "What are you building on top of that you haven't checked the foundation of recently?",
    prompts: {
      openers: ["What's something that keeps you sane when things get chaotic?","What's a practice — physical, spiritual, creative — that you protect no matter what?","Who in your life is your ground?"],
      deep: ["What's something you used to be anchored to that you've drifted from?","What would untether you — and how close to that edge have you been?","What are you standing on right now — and is it solid?"],
      perspective: ["Is Nigeria a place that grounds people or uproots them?","What do you think most people your age are missing as an anchor?","Is faith — in any form — essential for people doing what you do?"],
      reflective: ["When did you last feel completely grounded — and what was different about that time?","What are you building on top of that you haven't checked the foundation of recently?","What's the one thing you'd protect above everything if something had to give?"],
      closing: ["What are you going to return to?","What did tonight remind you to stand on?"],
    },
  },
]
export const kitFor = word => { const t = THEMES.find(x => x.word === word); return t && { first: t.prompts.openers[0], second: t.prompts.deep[0], pairs: t.pairs, spies: word === 'Enough' ? ENOUGH : SPIES } }
// What the Reunion asks, year after year. The moments are chosen fresh each December.
export const REUNION = {
  word: 'Your year in one word', toast: "To someone in this room, or a win from your year", promise: 'By next December, I will have…',
  story: "One true, surprising thing from your year that you're happy to have read out. Leave your name off; the table will guess.",
}
