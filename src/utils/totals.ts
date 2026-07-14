import type { Transaction } from '../types'

export const getYieldTotal = (t: Transaction): number =>
  t.yields?.reduce((s, y) => s + y.amount, 0) ?? 0

export const getTotalValue = (t: Transaction): number =>
  t.amount + getYieldTotal(t)

export const sumYields = (items: Transaction[]): number =>
  items.reduce((s, t) => s + getYieldTotal(t), 0)

export const sumTotalValue = (items: Transaction[]): number =>
  items.reduce((s, t) => s + getTotalValue(t), 0)

/* Principal only — the money that actually left the salary. Yields never did. */
export const sumAmount = (items: Transaction[]): number =>
  items.reduce((s, t) => s + t.amount, 0)
