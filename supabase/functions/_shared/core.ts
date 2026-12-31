// The few things every set of rules shares
export class Oops extends Error {} // a problem the person can read and act on

export type Row = Record<string, any>
export type Store = {
  all(table: string, where: Row): Promise<Row[]>
  add(table: string, row: Row): Promise<Row>
  set(table: string, where: Row, patch: Row): Promise<Row[]> // answers with the rows it changed
  drop(table: string, where: Row): Promise<void>
}
export type Pay = {
  start(p: { email: string; amount: number; reference: string; token: string }): Promise<string>
  check(reference: string): Promise<{ ok: boolean; amount: number }>
}
export type Env = { today: string; now: string; clock?: string; pay: Pay; phone(v: unknown): string | null; code(n: number): string }

export const text = (v: unknown, max = 300) => String(v ?? '').trim().slice(0, max)
// One way of writing a number, so the same person can never be on the list twice
export function normPhone(input: unknown): string | null {
  let d = String(input ?? '').replace(/\D/g, '')
  if (d.startsWith('00')) d = d.slice(2)
  if (/^2340[789]\d{9}$/.test(d)) d = '234' + d.slice(4) // +234 (0)803...
  if (d.startsWith('0') && d.length === 11) d = '234' + d.slice(1)
  if (d.length === 10 && /^[789]/.test(d)) d = '234' + d
  if (/^234[789]\d{9}$/.test(d)) return d
  if (d.startsWith('234')) return null
  return d.length >= 10 && d.length <= 15 && !d.startsWith('0') ? d : null // numbers from abroad
}

export const one = async (s: Store, t: string, w: Row) => (await s.all(t, w))[0] || null
export const isDate = (d: unknown) => /^\d{4}-\d{2}-\d{2}$/.test(String(d)) && !Number.isNaN(Date.parse(String(d)))
