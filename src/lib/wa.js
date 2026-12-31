export function waLink(text, phone) {
  let d = String(phone || '').replace(/\D/g, '')
  if (d.startsWith('0') && d.length === 11) d = '234' + d.slice(1)
  return `https://wa.me/${d}?text=${encodeURIComponent(text)}`
}
