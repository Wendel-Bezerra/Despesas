import { categoryForType } from './categories'
import { summarizeMonth, type BudgetLine } from './finance'
import { prevMonthKey } from './months'
import { getTotalValue } from './totals'
import type { AppData, MonthKey, Transaction } from '../types'

/* 'new': nothing last month. 'gone': nothing this month. */
export type ChangeStatus = 'new' | 'gone' | 'up' | 'down' | 'same'

export interface Delta {
  current: number
  previous: number
  /* current − previous; positive means spending more */
  diff: number
  /* % over the previous month. null when there is no base to compare against (previous = 0). */
  pct: number | null
  status: ChangeStatus
}

export interface CategoryChange extends Delta {
  key: string
  label: string
  color: string
}

export interface MonthComparison {
  month: MonthKey
  previousMonth: MonthKey
  /* False when the previous month has no spending — there is nothing to compare with. */
  hasPrevious: boolean
  /* Biggest absolute change first; categories that didn't move are left out. */
  categories: CategoryChange[]
  total: Delta
}

/* Works in cents so 0.1 + 0.2 style noise never shows up as a fake change. */
const cents = (n: number) => Math.round(n * 100)

export const delta = (current: number, previous: number): Delta => {
  const c = cents(current)
  const p = cents(previous)
  const d = c - p
  const status: ChangeStatus =
    d === 0 ? 'same' : p === 0 ? 'new' : c === 0 ? 'gone' : d > 0 ? 'up' : 'down'
  return {
    current: c / 100,
    previous: p / 100,
    diff: d / 100,
    pct: p > 0 ? (d / p) * 100 : null,
    status,
  }
}

const byCategory = (expenses: Transaction[]): Map<string, number> => {
  const totals = new Map<string, number>()
  for (const e of expenses) {
    const k = categoryForType(e.type).key
    totals.set(k, (totals.get(k) ?? 0) + getTotalValue(e))
  }
  return totals
}

/* Spending per category in `month` against the month before. Both sides come from summarizeMonth,
   so card purchases count in the month their fatura is due, like everywhere else. */
export const compareMonths = (data: AppData, month: MonthKey): MonthComparison => {
  const previousMonth = prevMonthKey(month)
  const now = summarizeMonth(data, month)
  const before = summarizeMonth(data, previousMonth)
  const cur = byCategory(now.expenses)
  const prev = byCategory(before.expenses)

  const categories: CategoryChange[] = []
  for (const key of new Set([...cur.keys(), ...prev.keys()])) {
    const d = delta(cur.get(key) ?? 0, prev.get(key) ?? 0)
    if (d.status === 'same') continue
    const cat = categoryForType(key)
    categories.push({ key, label: cat.label, color: cat.color, ...d })
  }
  categories.sort((a, b) => Math.abs(b.diff) - Math.abs(a.diff) || a.label.localeCompare(b.label))

  const total = delta(now.totalExpenses, before.totalExpenses)
  return { month, previousMonth, hasPrevious: total.previous > 0, categories, total }
}

export type BudgetLevel = 'ok' | 'warn' | 'over'

export const BUDGET_WARN_RATIO = 0.8

export interface BudgetAlert extends BudgetLine {
  level: BudgetLevel
  /* Left to spend before the limit; 0 once it is reached */
  remaining: number
  /* How far past the limit; 0 while under it */
  exceeded: number
}

/* Tags each budget line and puts the most consumed first. */
export const budgetAlerts = (lines: BudgetLine[]): BudgetAlert[] =>
  lines
    .map((l): BudgetAlert => {
      const left = (cents(l.limit) - cents(l.spent)) / 100
      /* Compared in cents so 99.999…% from float sums still counts as reaching the limit. */
      const level: BudgetLevel =
        left <= 0 ? 'over' : cents(l.spent) >= cents(l.limit * BUDGET_WARN_RATIO) ? 'warn' : 'ok'
      return { ...l, level, remaining: Math.max(0, left), exceeded: Math.max(0, -left) }
    })
    .sort((a, b) => b.ratio - a.ratio)
