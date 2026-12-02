import type { Transaction } from '../types'

export const getYieldTotal = (t: Transaction): number =>
  t.yields?.reduce((s, y) => s + y.amount, 0) ?? 0

export const getWithdrawnTotal = (t: Transaction): number =>
  t.withdrawals?.reduce((s, w) => s + w.amount, 0) ?? 0

/* What a record is worth now: applied + yields − withdrawals. For expenses it's just the amount. */
export const getTotalValue = (t: Transaction): number =>
  t.amount + getYieldTotal(t) - getWithdrawnTotal(t)

export const sumYields = (items: Transaction[]): number =>
  items.reduce((s, t) => s + getYieldTotal(t), 0)

export const sumTotalValue = (items: Transaction[]): number =>
  items.reduce((s, t) => s + getTotalValue(t), 0)

/* Principal only — the money that actually left the salary. Yields never did. */
export const sumAmount = (items: Transaction[]): number =>
  items.reduce((s, t) => s + t.amount, 0)

/* What an investment was worth at the end of `month`: yields and withdrawals recorded after it
   don't count yet. Old entries without a month always count. */
export const valueAt = (t: Transaction, month: string): number =>
  t.amount +
  (t.yields ?? []).reduce((s, y) => (!y.month || y.month <= month ? s + y.amount : s), 0) -
  (t.withdrawals ?? []).reduce((s, w) => (!w.month || w.month <= month ? s + w.amount : s), 0)
