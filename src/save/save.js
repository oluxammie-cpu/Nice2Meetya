// A date people can put in their calendar from one link
import '@fontsource/bebas-neue/400.css'
import '@fontsource/cormorant-garamond/400.css'
import '@fontsource/cormorant-garamond/400-italic.css'
import '@fontsource/cormorant-garamond/600.css'
import '@fontsource/cormorant-garamond/600-italic.css'
import '@fontsource/dm-sans/400.css'
import '@fontsource/dm-sans/500.css'
import '../index.css'
import './save.css'

// Android opens Google Calendar; an iPhone, and anything else, takes the calendar file
const add = document.getElementById('add'), other = document.getElementById('other')
if (/Android/i.test(navigator.userAgent)) {
  const file = add.href
  add.href = other.href
  other.href = file
  other.removeAttribute('target')
  other.textContent = 'I use another calendar'
}
