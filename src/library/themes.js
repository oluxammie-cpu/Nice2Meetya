// Sam's themes, one word each that people already struggle with: what each is about, its This or That pairs and its questions.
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
  },
  {
    word: "Belonging", about: "What did you give up to fit in?", one: "Where do you feel most at home?",
    pairs: [["Fit in","Stand out"],["Roots","Wings"],["Be understood","Be yourself"],["Go back","Go further"],["Keep it as it was","Make it yours"],["Rooted","Adaptable"],["Your own people","New people"]],
    ask: "What did you change about yourself so that people would accept you, and would you change it back?",
    spies: [
      { title: "The Two Accents", brief: "Find someone who becomes a slightly different person when they go home. Find out what changes: the food, the language, the way they talk." },
      { title: "The Returnee", brief: "Find someone who left a place and came back. Find out what they missed that surprised them." },
      { title: "The Last One", brief: "Find someone who still does something the way their grandparents did. Find out whether their children will." },
    ],
    prompts: {
      openers: ["What do you still do exactly the way your grandparents did?","Where in the world have you felt most at home, apart from home?","What's a word in your language that English has never managed to translate?"],
      deep: ["What did you change about yourself so that people would accept you, and would you change it back?","When did you last feel like the odd one out, and what did you do about it?","What are your children, or the younger ones around you, losing that you wish they had?"],
      perspective: ["Is the whole world becoming one place, and is that good for us?","Is Nigeria a place that grounds people or uproots them?","What have we lost that you'd bring back, and what are you glad is gone?"],
      reflective: ["Which of your names do you answer to most easily, and why that one?","What did you used to hold on to that you've drifted from?"],
      closing: ["What are you going back to?"],
    },
  },
  {
    word: "Luck", about: "How much of it was really you?", one: "What's the luckiest thing about you?",
    pairs: [["Grace","Grind"],["Who you know","What you know"],["Earned it","Was given it"],["Right time","Right person"],["Say thank you","Take the credit"],["Wait for it","Go and find it"],["Born with it","Built it"]],
    ask: "What's the one thing that, if it hadn't happened, you wouldn't be where you are?",
    spies: [
      { title: "The Wrong Turn", brief: "Find someone whose best opportunity came from a mistake, a delay or a missed appointment. Get the full story." },
      { title: "The Door Opener", brief: "Find someone whose life changed because one person mentioned their name. Find out whether that person knows." },
      { title: "The Near Miss", brief: "Find someone who nearly took a very different road. Find out what stopped them." },
    ],
    prompts: {
      openers: ["What's the best thing that ever happened to you by accident?","Who opened a door for you, and did you know it at the time?","Are you the lucky one in your family? Who is?"],
      deep: ["What's the one thing that, if it hadn't happened, you wouldn't be where you are?","Who worked as hard as you did and didn't get what you got?","What have you taken credit for that was really someone else's kindness?"],
      perspective: ["When people say \"it's God\", are they being humble or leaving out the hard work?","Would you rather be the smartest person in the room or the best connected?","Can you teach your children to be lucky?"],
      reflective: ["What went wrong for you that you're now grateful for?","If you had to start again with only what you know now, how far would you get?"],
      closing: ["Whose luck could you be this month?"],
    },
  },
  {
    word: "Control", about: "What are you holding that you should have let go of?", one: "What can't you stop checking on?",
    pairs: [["Plan it","Let it happen"],["Do it yourself","Trust someone"],["Safe","Free"],["Know the ending","Be surprised"],["Hold on","Hand over"],["Fix it","Accept it"],["Ask questions","Go with it"]],
    ask: "What would fall apart if you stopped managing it, and are you sure?",
    spies: [
      { title: "The Spreadsheet", brief: "Find the person here with the most detailed plan for something that doesn't need one. A holiday counts. Find out what happened when it went off plan." },
      { title: "The Handover", brief: "Find someone who gave up control of something they built or ran. Find out what the first week felt like." },
      { title: "Plan B", brief: "Find someone living their Plan B and happier for it. Find out when they stopped calling it Plan B." },
    ],
    prompts: {
      openers: ["Are you the planner in your house or the one who gets planned for?","What do you insist on doing yourself because nobody does it properly?","When did a plan fall through and turn out better?"],
      deep: ["What would fall apart if you stopped managing it, and are you sure?","Who have you held on to too tightly?","What were you most afraid of losing five years ago, and did you lose it?"],
      perspective: ["Is it possible to plan a life in Lagos?","Do people who like control make better parents or worse ones?","Does having more money give you more control, or more to worry about?"],
      reflective: ["What are you trying to control because you can't control something else?","When did somebody trust you with something before you were ready?"],
      closing: ["What will you leave alone this month?"],
    },
  },
  {
    word: "Help", about: "When last did you ask for it?", one: "What do you find hardest to ask for?",
    pairs: [["Ask","Manage"],["Family","Strangers"],["Give quietly","Let them know"],["Do it for them","Show them how"],["Say yes","Protect your time"],["Advice","A listening ear"],["Offer first","Wait to be asked"]],
    ask: "What are you struggling with quietly that somebody in this room could probably sort out?",
    spies: [
      { title: "The Quiet Giver", brief: "Find someone who helped a person and never told anybody. See how close you can get to the story. If they tell you, it stays between you." },
      { title: "The Stranger", brief: "Find someone who was rescued by a person they had never met and never saw again. Get the full story." },
      { title: "The Match", brief: "Find two people in this room who could solve a problem for each other and don't know it yet. Introduce them before the evening ends." },
    ],
    prompts: {
      openers: ["Who do people send to you, and what do they come for?","When did a stranger last help you?","What are you surprisingly good at that people never think to ask you for?"],
      deep: ["What are you struggling with quietly that somebody in this room could probably sort out?","When did you need help and not ask, and what did it cost you?","Who helped you once and changed everything after it?"],
      perspective: ["Is it harder to ask family for help or strangers?","When does helping someone start to spoil them?","Do men and women ask for help differently here?"],
      reflective: ["Who always checks on you, and who checks on them?","Whose request did you turn down that you still think about?"],
      closing: ["What will you ask somebody for before this week ends?"],
    },
  },
  {
    word: "Risk", about: "What have you been too careful about?", one: "What's the bravest thing you've done?",
    pairs: [["Leap","Look"],["Sure thing","Big win"],["Go alone","Find a partner"],["Regret doing it","Regret not doing it"],["Tell people first","Show them after"],["Salary","Business"],["Now","When I'm ready"]],
    ask: "What would you have started by now if you weren't so sensible?",
    spies: [
      { title: "The Resignation", brief: "Find someone who left something secure with nothing lined up. Find out what they told their parents." },
      { title: "The One That Failed", brief: "Find someone who took a big chance and lost. Find out whether they'd do it again; the answer is often yes." },
      { title: "The Careful One", brief: "Find someone who said no to a chance and is still glad they did. Find out how they knew." },
    ],
    prompts: {
      openers: ["What's the boldest thing you've done that nobody expected from you?","Are you more careful now than you were at 25?","What did everybody warn you about that turned out fine?"],
      deep: ["What would you have started by now if you weren't so sensible?","What did your biggest risk cost, and who else paid for it?","What chance did you let go that you still think about?"],
      perspective: ["Is it riskier to stay in Nigeria or to leave?","Is it fair to take a big risk when people depend on you?","Do we praise risk only when it works?"],
      reflective: ["What are you calling patience that is really fear?","Who made it safe for you to try things?"],
      closing: ["What small risk will you take before we meet again?"],
    },
  },
  {
    word: "Trust", about: "What does it take to get yours?", one: "What makes you trust someone?",
    pairs: [["Give it","Let them earn it"],["Gut","Evidence"],["One chance","Two chances"],["Open book","Closed door"],["Check on them","Leave them to it"],["A handshake","A contract"],["Trust the person","Trust the record"]],
    ask: "Who did you trust too quickly, and who did you take too long to trust?",
    spies: [
      { title: "The Handshake", brief: "Find someone who did serious business on nothing but a person's word. Find out how it ended." },
      { title: "First Impressions", brief: "Find someone who disliked a person at first and now trusts them completely. Find out what changed." },
      { title: "The Key", brief: "Find out who here has given a neighbour or a friend a key to their house, and how they decided." },
    ],
    prompts: {
      openers: ["How do you decide whether you trust someone you've just met?","Who outside your family could you hand your phone to, unlocked?","What's the most trusting thing you've ever done?"],
      deep: ["Who did you trust too quickly, and who did you take too long to trust?","Has anyone won your trust back after losing it? How?","What do people trust you with that you find heavy?"],
      perspective: ["Is it possible to do business here on trust alone?","Should couples have each other's passwords?","Are we less trusting than our parents were, or only better informed?"],
      reflective: ["When did somebody believe in you with no evidence at all?","Do you trust yourself with the thing you want most?"],
      closing: ["Who will you give a little more room to?"],
    },
  },
  {
    word: "Time", about: "Who is getting the best of yours?", one: "What do you never have time for?",
    pairs: [["Now","Later"],["More money","More time"],["Long way","Short cut"],["Look back","Look ahead"],["Be early","Be ready"],["Morning","Midnight"],["Fill the day","Leave some space"]],
    ask: "If somebody looked at how you spent last month, who would they say matters most to you?",
    spies: [
      { title: "The Free Hour", brief: "Find someone who has protected one part of their week for years, no matter what. Find out what it is and what they've turned down for it." },
      { title: "The Late Bloomer", brief: "Find someone who started something when others said it was too late. Find out what made them ignore everybody." },
      { title: "Ten Minutes", brief: "Find out whose life was changed by a conversation of ten minutes or less. Find out what was said." },
    ],
    prompts: {
      openers: ["What would you do with a free Tuesday and no phone?","What age have you enjoyed the most so far?","What do you always make time for, however busy it gets?"],
      deep: ["If somebody looked at how you spent last month, who would they say matters most to you?","What have you been saying you'll do \"when things settle down\"?","Whose time did you think you had more of?"],
      perspective: ["Is Lagos stealing your time, or are you giving it away?","Is there a right age to marry, build a house or change careers?","Would you take half your pay for half your hours?"],
      reflective: ["What did you rush that you wish you had enjoyed?","What are you glad you waited for?"],
      closing: ["Who gets an hour of your time this week?"],
    },
  },
  {
    word: "Distance", about: "Who have you drifted from, and did you mean to?", one: "Who do you miss?",
    pairs: [["Call","Wait for the call"],["Few","Many"],["Fix it","Let it fade"],["Old friends","New friends"],["Say goodbye","Just go"],["Voice note","Phone call"],["Live close","Visit often"]],
    ask: "Who was once your closest friend, and what happened?",
    spies: [
      { title: "The Long Call", brief: "Find someone who keeps a close friendship with a person in another country. Find out how they do it." },
      { title: "The Comeback", brief: "Find someone who got a friend or a relative back after years of silence. Find out who called first." },
      { title: "The Group Chat", brief: "Find out who here has the oldest group chat that is still alive, and who keeps it going." },
    ],
    prompts: {
      openers: ["Who have you known the longest that isn't family?","Who left Lagos that you still haven't got used to being without?","Are you the one who calls or the one who gets called?"],
      deep: ["Who was once your closest friend, and what happened?","Is there somebody you'd like to reach out to but don't know how to start?","When did you realise a friendship had ended?"],
      perspective: ["Has japa changed your friendships more than marriage or children did?","Can you be close to someone you haven't seen in five years?","Is it harder for men to keep friends?"],
      reflective: ["Who might be thinking the same about you?","Who did you grow apart from that taught you something you still use?"],
      closing: ["Whose number will you dial tomorrow?"],
    },
  },
  {
    word: "Respect", about: "Who gets yours, and why?", one: "What earns your respect fastest?",
    pairs: [["Age","Ability"],["Name","Title"],["Liked","Respected"],["Correct them","Let them find out"],["Speak up","Wait your turn"],["Stand up to greet","A nod is fine"],["Demand it","Deserve it"]],
    ask: "When did you keep quiet out of respect and wish you hadn't?",
    spies: [
      { title: "The Junior", brief: "Find someone who learned something important from a person much younger than them. Find out what it was and how they took it." },
      { title: "No Titles", brief: "Find someone who is a much bigger deal than they've let on tonight. Don't tell them you've noticed." },
      { title: "The Gateman", brief: "Find someone who can tell you the name and the story of a person most people walk past every day." },
    ],
    prompts: {
      openers: ["Whose opinion makes you sit up straight?","What do people call you at home that nobody at work knows?","What's the smallest thing somebody can do to lose your respect?"],
      deep: ["When did you keep quiet out of respect and wish you hadn't?","Who do you respect but don't like?","Who treated you well before you were anybody?"],
      perspective: ["Has calling people by their first names made us closer or ruder?","Can you respect someone and tell them no?","Should children be allowed to disagree with their parents in front of visitors?"],
      reflective: ["Who have you underestimated?","What do you want to be respected for that people rarely notice?"],
      closing: ["Who should hear from you that you respect them?"],
    },
  },
  {
    word: "Joy", about: "When last did you have some for no reason?", one: "What always makes you laugh?",
    pairs: [["Big party","Small table"],["Save it","Spend it"],["Planned","Unplanned"],["Share the news","Keep it to yourself"],["Dance","Watch"],["Laugh about it","Learn from it"],["Go out","Stay in"]],
    ask: "What did you enjoy as a child that you stopped doing, and why did you stop?",
    spies: [
      { title: "The Hidden Dancer", brief: "Find the person least likely to dance tonight, and find out the last time they did." },
      { title: "The Small Thing", brief: "Find someone whose best moment this year cost nothing. Get every detail." },
      { title: "The Old Hobby", brief: "Find someone who was seriously good at something they no longer do. Find out what it would take for them to start again." },
    ],
    prompts: {
      openers: ["What was the last thing that made you laugh till you cried?","What song gets you off your chair every time?","What do you enjoy that people find surprising?"],
      deep: ["What did you enjoy as a child that you stopped doing, and why did you stop?","When did something good happen and you found you couldn't enjoy it?","Who do you laugh with the most, and when did you last see them?"],
      perspective: ["Do we celebrate people for themselves or for the pictures?","Is it all right to be happy when things around you are hard?","Do you need money to enjoy Lagos?"],
      reflective: ["What good news have you been keeping to yourself?","What do you keep postponing until you've earned it?"],
      closing: ["What will you do this week just because you like it?"],
    },
  },
  {
    word: "Peace", about: "What has keeping it cost you?", one: "What disturbs your peace?",
    pairs: [["Say it","Let it pass"],["Kind","Honest"],["Apologise first","Wait for theirs"],["Be right","Be close"],["Push through","Walk away"],["Talk now","Sleep on it"],["Smooth it over","Bring it up"]],
    ask: "What have you kept quiet about to keep the peace, and is it peaceful?",
    spies: [
      { title: "The Peacemaker", brief: "Find the person everybody in their family calls when there's a quarrel. Find out who they call." },
      { title: "The Useful Quarrel", brief: "Find someone whose relationship got better after a serious disagreement. Find out what was finally said." },
      { title: "The Walkaway", brief: "Find someone who walked away from an argument they could have won. Find out why." },
    ],
    prompts: {
      openers: ["Who is the peacemaker in your family, and who gives them work?","What little thing do you and someone you love never agree on?","What's a disagreement that changed how you think?"],
      deep: ["What have you kept quiet about to keep the peace, and is it peaceful?","Who in your life tells you the truth, and how do you take it?","When did you apologise for something that wasn't your fault?"],
      perspective: ["Is it better to be right or to be at peace at home?","Does \"let it go\" ever really work?","Do you think comfort makes people sharper or softer?"],
      reflective: ["What conversation have you been avoiding?","Which relationship got stronger because you two could argue?"],
      closing: ["What will you stop smoothing over?"],
    },
  },
  {
    word: "The Second Act", about: "For people who know the first chapter wasn't the whole story.",
    pairs: [["Reinvent","Double down"],["Let it go","Honour it"],["Start over","Build on it"],["Who you were","Who you're becoming"],["Burn it down","Renovate"],["Announce it","Just begin"],["Young and bold","Older and wiser"]],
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
    word: "Inheritance", about: "What did you receive? What are you passing on?",
    pairs: [["Carry it forward","Put it down"],["Build on it","Start from scratch"],["Theirs","Your own"],["Protect it","Redefine it"],["Given","Earned"],["Leave them money","Leave them a name"],["Mother's side","Father's side"]],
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
    pairs: [["Slow and deliberate","Fast and responsive"],["Keep going","Recalibrate"],["Rest is earned","Rest is required"],["Follow the energy","Choose the direction"],["Move first","Think first"],["Finish it","Start something new"],["Small steps","One big jump"]],
    ask: "What are you in motion on right now that deserves a pause?",
    prompts: {
      openers: ["What's something you've kept going on for so long you've forgotten why you started?","What's the most intentional thing you've done in the last six months?","When you're in flow — really in it — what does that feel like?","When did you last sit with nothing to do and not reach for your phone?"],
      deep: ["What are you moving toward right now — and is it what you actually want?","What's something you stopped that you thought would feel like failure but actually felt like relief?","What's the difference between your productive days and your merely busy ones?","What are you afraid you'd have to face if things slowed down?"],
      perspective: ["Is it possible to have too much momentum — to be moving too fast to change direction?","Do you think hustle culture has done more damage than good to your generation?","What's the most overrated productivity advice you've ever received?","Is busyness a status symbol in Lagos, and what is that costing us?"],
      reflective: ["What are you in motion on right now that deserves a pause?","When did you last stop long enough to ask if the direction was right?","What would you do with a month of no momentum — no pressure, no forward motion?"],
      closing: ["What are you going to slow down enough to actually feel?","What did tonight give you permission to stop?"],
    },
  },
  {
    word: "Visibility", about: "Who sees the real work? Who sees the real you?",
    pairs: [["Be seen","Do the work"],["Build in public","Build in private"],["Own the room","Own the outcome"],["Be praised","Be paid"],["Be known","Be understood"],["Post it","Keep it"],["Show your work","Let results speak"]],
    ask: "What are you protecting by staying invisible in a particular area of your life?",
    prompts: {
      openers: ["Who in your life sees you most accurately — and do they know that?","What's something you do well that almost no one knows about?","What's the gap between how you present yourself and how you actually are?"],
      deep: ["What would people see if they could watch you work for a week with no performance involved?","Is there a version of you that you've hidden so long you've forgotten it's there?","What's something you've made yourself smaller to avoid being seen doing?","Who are you still trying to prove something to, and do they even know it?"],
      perspective: ["In Lagos, is visibility a career asset or a liability — or both?","Do you think the people who shout loudest are usually the ones doing the most?","What's the cost of being misread — and how much energy do you spend managing it?"],
      reflective: ["What would change if the right people could see what you actually do?","What are you protecting by staying invisible in a particular area of your life?","Who do you wish saw you differently — and what would it take?","What have you achieved that you still don't fully own?"],
      closing: ["What are you ready to stop hiding?","What did tonight make visible for you that you hadn't named before?"],
    },
  },
  {
    word: "The Cost", about: "You've been paying. Have you been counting?",
    pairs: [["Pay now","Pay later"],["Count it first","Learn as you go"],["Your time","Your money"],["Pay it yourself","Share the bill"],["Say what it cost you","Keep it to yourself"],["Cheap and now","Dear and lasting"],["Worth it","Too high"]],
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
    pairs: [["Ask permission","Ask forgiveness"],["Earned it","Took it"],["Wait for it","Go ahead"],["Lead","Be invited"],["Break it","Rewrite it"],["Tell your parents first","Tell them after"],["Follow the rule","Know who made it"]],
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
    word: "Enough", about: "An evening for people who keep going. The question is why.",
    pairs: [["More","Enough"],["Push harder","Let it be"],["Restless","Content"],["Build more","Protect what's yours"],["Prove it","Know it"]],
    ask: "What would you stop doing if you genuinely believed you'd already done enough?",
    prompts: {
      openers: ["What does a day where you did enough actually look like?","When did you last feel like you had everything you needed?","What's something you've been chasing that you haven't stopped to question?","What's something you wanted badly five years ago that you no longer want?"],
      deep: ["What would you stop doing if you genuinely believed you'd already done enough?","Is the version of success you're working toward actually yours — or did someone else define it for you?","What's the cost of never feeling like enough — and who's paying it?","What's an appetite you have that you've been embarrassed to admit?"],
      perspective: ["Is ambition a virtue or an inability to be satisfied?","Do you think the most driven people you know are happy?","What's the difference between contentment and settling — and who decides?"],
      reflective: ["What's something you've already done that you haven't given yourself credit for?","If you stopped right now — no more building, no more growing — what would you have?","What does 'enough' mean to the people who love you, versus what it means to you?"],
      closing: ["What are you going to stop waiting for permission to call enough?","What did tonight remind you that you already have?"],
    },
  },
]
export const kitFor = word => { const t = THEMES.find(x => x.word === word); return t && { first: t.prompts.openers[0], second: t.prompts.deep[0], word: t.one || '', pairs: t.pairs, spies: word === 'Enough' ? ENOUGH : t.spies || SPIES } }
// What the Reunion asks, year after year. The moments are chosen fresh each December.
export const REUNION = {
  word: 'Your year in one word', toast: "To someone in this room, or a win from your year", promise: 'By next December, I will have…',
  story: "One true, surprising thing from your year that you're happy to have read out. Leave your name off; the table will guess.",
}
