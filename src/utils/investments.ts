import { normalize } from './categories'
import { getTransactionMonth, monthKey, type MonthKey } from './months'
import { valueAt } from './totals'
import type { Transaction } from '../types'

/* Options offered in the "novo investimento" select. */
export const INVESTMENT_TYPES = [
  'Renda Fixa',
  'Tesouro Direto',
  'Ações',
  'Fundos Imobiliários',
  'Cripto',
  'Poupança',
] as const

const COLORS: Record<string, string> = {
  'renda fixa': 'rgb(var(--invest))',
  'tesouro direto': '#3aa0d9',
  tesouro: '#3aa0d9',
  acoes: '#6a5ae0',
  'fundos imobiliarios': '#2bb0a0',
  fiis: '#2bb0a0',
  cripto: '#e0894f',
  crypto: '#e0894f',
  poupanca: '#8a94a6',
}

const FALLBACK = 'rgb(var(--invest))'

export const investmentColor = (type: string): string =>
  COLORS[normalize(type)] ?? FALLBACK

export const daysInMonth = (month: MonthKey): number => {
  const [y, m] = month.split('-').map(Number)
  return new Date(y, m, 0).getDate()
}

/* Day of the month an ISO timestamp falls on in `month` (local time), or null if it's another month. */
const dayIn = (iso: string, month: MonthKey): number | null => {
  const d = new Date(iso)
  return monthKey(d) === month ? d.getDate() : null
}

export interface MonthYield {
  amount: number
  /* Days the money was invested this month, and the month's length */
  days: number
  monthDays: number
}

/*
  What the turn of `month` credits. The monthly rate is spread over the days of the month and
  compounded, so a full month earns exactly the rate and money applied on day 16 of 30 earns the
  rate for 15 days: value × ((1 + rate)^(15/30) − 1).
  - The base is the value at the end of the month (applied + earlier yields − withdrawals), so
    yields from previous turns earn too.
  - Money withdrawn during the month still earns for the days it stayed in.
  Rounded to cents, as a bank would.
*/
export const monthYield = (t: Transaction, month: MonthKey): MonthYield => {
  const monthDays = daysInMonth(month)
  const none = { amount: 0, days: 0, monthDays }
  const applied = getTransactionMonth(t)
  if (t.kind !== 'investment' || !t.rate || t.rate <= 0 || applied > month) return none

  /* Applied this month: from the day you informed. Applied before: the whole month. */
  const start = applied === month ? (dayIn(t.createdAt, month) ?? 1) : 1
  const days = monthDays - start + 1
  const grow = (d: number) => Math.pow(1 + t.rate! / 100, Math.max(0, d) / monthDays) - 1

  let amount = Math.max(0, valueAt(t, month)) * grow(days)
  for (const w of t.withdrawals ?? []) {
    if (w.month !== month) continue
    const out = dayIn(w.createdAt, month) ?? start
    amount += w.amount * grow(out - start)
  }
  return { amount: Math.round(amount * 100) / 100, days, monthDays }
}

export const nextYield = (t: Transaction, month: MonthKey): number => monthYield(t, month).amount
