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
export const one = async (s: Store, t: string, w: Row) => (await s.all(t, w))[0] || null
export const isDate = (d: unknown) => /^\d{4}-\d{2}-\d{2}$/.test(String(d)) && !Number.isNaN(Date.parse(String(d)))
