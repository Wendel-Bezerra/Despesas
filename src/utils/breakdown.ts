import { allCategories, categoryForType } from './categories'
import { getTotalValue } from './totals'
import type { Transaction } from '../types'

export interface CategorySlice {
  key: string
  label: string
  color: string
  amount: number
  /* Share of the total, 0–100 */
  pct: number
  /* Share of the largest category, 0–100 — used for bar widths */
  barPct: number
}

/* Aggregate expenses by category, largest first. Categories with no spend are dropped. */
export const categoryBreakdown = (expenses: Transaction[]): CategorySlice[] => {
  const totals = new Map<string, number>()
  for (const e of expenses) {
    const cat = categoryForType(e.type)
    totals.set(cat.key, (totals.get(cat.key) ?? 0) + getTotalValue(e))
  }

  const total = [...totals.values()].reduce((s, v) => s + v, 0)
  const max = Math.max(1, ...totals.values())

  return allCategories()
    .filter((c) => totals.has(c.key))
    .map((c) => {
      const amount = totals.get(c.key) as number
      return {
        key: c.key,
        label: c.label,
        color: c.color,
        amount,
        pct: total > 0 ? (amount / total) * 100 : 0,
        barPct: (amount / max) * 100,
      }
    })
    .sort((a, b) => b.amount - a.amount)
}
