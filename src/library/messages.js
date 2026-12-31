// Messages a host sends often, ready to use. Saving your own version under the same name replaces the one here.
// Invitations, payment reminders, a new date and the thank-you live inside each edition, because they need its details.
const hi = "Hi {first name}, trust you're doing great!"
export const READY = [
  { title: 'Are you still interested?', to: 'waitlist', body: `${hi}\n\nYou asked about joining us at Nice2Meetya! a while back and I haven't forgotten. We hold our next evening on Sunday 28 March, and I'd like to know if you're still interested before I start giving out seats.\n\nIf you are, let me know and I'll call you for a quick chat.\n\nSam` },
  { title: 'A quick call first', to: 'asked', body: `${hi}\n\nThank you for asking for a seat at Nice2Meetya! We keep the room small, so I like to have a quick word with everyone before their first evening; it takes about ten minutes.\n\nWhen is a good time to call you?\n\nSam` },
  { title: 'Your own page', to: 'attended', body: `${hi}\n\nYou now have your own page with us. It's where you'll reserve your seat, see the people you've met and invite someone you think we should meet: {their link}\n\nDo keep the link to yourself; it's yours alone.\n\nSam` },
  { title: 'The 2027 dates', to: 'attended', body: `Hi {first name}, happy new year!\n\nI'd like you to have our dates early this time, so nothing else takes them:\n\n• Sunday 28 March\n• Saturday 12 June\n• Friday 1 October\n• Tuesday 28 December, the Reunion\n\nSeats for March open on 22 February and you'll hear from me first.\n\nSam` },
  { title: 'What should we talk about?', to: 'attended', body: `${hi}\n\nI'm putting our next evening together and I'd rather we talk about what you care about. There's a list on your page; pick the ones you like, or add yours: {their link}\n\nThe favourites go to a vote and the winner becomes our theme.\n\nSam` },
  { title: "We haven't seen you in a while", to: 'quiet', body: `${hi}\n\nIt's been a while since you were last with us and I'd really like to have you back. What would make it easier for you to come; the date, the distance, or something else? You can be plain with me.\n\nSam` },
  { title: 'Thank you for bringing someone', to: 'all', body: `${hi}\n\nThank you for bringing your friend along; you have a good eye for people. I hope you both had a good time, and please keep them coming.\n\nSam` },
]
