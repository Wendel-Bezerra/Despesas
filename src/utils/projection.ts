import { getTransactionMonth, nextMonthKey, type MonthKey } from './months'
import type { Transaction } from '../types'

const cents = (n: number): number => Math.round(n * 100) / 100

export interface PatrimonyPoint {
  month: MonthKey
  /* Money put in and still there: applied − withdrawals */
  contributed: number
  /* Accumulated yields still in the balance */
  yields: number
  /* contributed + yields — same number as summing valueAt(t, month) */
  total: number
}

/* Months are capped so corrupt data (a record dated 1970) can't build a giant chart. */
const MAX_HISTORY_MONTHS = 240

/*
  Invested balance at the end of each month, from the first month with an investment up to `end`.
  Same rule as valueAt: a yield or withdrawal counts from the month it carries; old entries
  without a month count from the start.
  A withdrawal comes out of the principal first; only what exceeds it eats into the yields, so
  "aportado" never goes negative.
*/
export const patrimonyHistory = (items: Transaction[], end: MonthKey): PatrimonyPoint[] => {
  const investments = items.filter((t) => t.kind === 'investment')
  let first: MonthKey | null = null
  for (const t of investments) {
    const m = getTransactionMonth(t)
    if (first === null || m < first) first = m
  }
  if (first === null || first > end) return []

  const months: MonthKey[] = []
  for (let m = first; m <= end; m = nextMonthKey(m)) months.push(m)
  const window = months.slice(-MAX_HISTORY_MONTHS)

  return window.map((month) => {
    let contributed = 0
    let yields = 0
    for (const t of investments) {
      if (getTransactionMonth(t) > month) continue
      const earned = (t.yields ?? []).reduce(
        (s, y) => (!y.month || y.month <= month ? s + y.amount : s),
        0,
      )
      const out = (t.withdrawals ?? []).reduce(
        (s, w) => (!w.month || w.month <= month ? s + w.amount : s),
        0,
      )
      const principal = Math.max(0, t.amount - out)
      contributed += principal
      yields += t.amount + earned - out - principal
    }
    contributed = cents(contributed)
    yields = cents(yields)
    return { month, contributed, yields, total: cents(contributed + yields) }
  })
}

export interface SimulationInput {
  initial: number
  /* Added at the start of every month after the first — the initial value is the first aporte */
  monthly: number
  /* % per month */
  rate: number
  months: number
}

export interface SimulationPoint {
  /* 0 = today, before any yield */
  month: number
  value: number
  contributed: number
  interest: number
}

export const MAX_SIMULATION_MONTHS = 600

const clean = (n: number): number => (Number.isFinite(n) && n > 0 ? n : 0)

/*
  Same rule as the app: the rate is credited at the turn of the month on what is there at that
  moment, rounded to cents. The value of month N is what you have right after the Nth turn;
  the next aporte goes in after that, at the start of the following month.
  1000 + 1000/month at 1%: month 1 = 1010, month 2 = (1010 + 1000) × 1.01 = 2030.10.
*/
export const simulate = (input: SimulationInput): SimulationPoint[] => {
  const initial = cents(clean(input.initial))
  const monthly = cents(clean(input.monthly))
  const rate = clean(input.rate) / 100
  const months = Math.min(MAX_SIMULATION_MONTHS, Math.floor(clean(input.months)))

  const points: SimulationPoint[] = [{ month: 0, value: initial, contributed: initial, interest: 0 }]
  let value = initial
  let contributed = initial
  for (let m = 1; m <= months; m++) {
    if (m > 1) {
      value += monthly
      contributed += monthly
    }
    value = cents(value + value * rate)
    contributed = cents(contributed)
    points.push({ month: m, value, contributed, interest: cents(value - contributed) })
  }
  return points
}

/*
  How many months until `saved` grows to `target` at the simulator's pace (same rule as simulate).
  0 when it's already there; null when it doesn't get there within `limit` months.
*/
export const monthsToReach = (
  target: number,
  saved: number,
  monthly: number,
  rate: number,
  limit = MAX_SIMULATION_MONTHS,
): number | null => {
  let value = cents(clean(saved))
  if (!(target > 0) || value >= target) return 0
  const add = cents(clean(monthly))
  const r = clean(rate) / 100
  if (add === 0 && (r === 0 || value === 0)) return null
  for (let m = 1; m <= limit; m++) {
    if (m > 1) value += add
    value = cents(value + value * r)
    if (value >= target) return m
  }
  return null
}
