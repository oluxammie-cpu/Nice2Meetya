// Everything an evening can be made of: its name and about how many minutes to plan for.
export const PARTS: Record<string, [string, number]> = {
  doors: ['Arrivals and games', 105],
  word: ['One word each', 5],
  moments: ['The year in moments', 40],
  tables: ['First tables', 35],
  topics: ['Second tables', 25],
  pairs: ['This or That', 15],
  dinner: ['Dinner at the long table', 60],
  stories: ['Whose story is this?', 30],
  fishbowl: ['Fishbowl', 30],
  toast: ['Raise a glass', 15],
  promise: ['Private commitments', 15],
  closing: ['Closing question', 15],
}
// The evenings we know work. A host picks one and changes what they like.
export const STYLES: Record<string, { name: string; run: string[] }> = {
  theme: { name: 'A themed evening', run: ['doors', 'tables', 'topics', 'pairs', 'dinner', 'closing'] },
  table: { name: 'One table, for a small room', run: ['doors', 'word', 'pairs', 'dinner', 'toast', 'closing'] },
  reunion: { name: 'The Reunion', run: ['doors', 'moments', 'dinner', 'stories', 'fishbowl', 'toast', 'promise', 'closing'] },
}
