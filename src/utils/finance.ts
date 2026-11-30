import { categoryForType } from './categories'
import { getTransactionMonth, nextMonthKey } from './months'
import { getTotalValue, sumAmount, sumTotalValue } from './totals'
import type { AppData, Change, MonthKey, MonthRecord, RecurringExpense, Transaction } from '../types'

export const monthRecord = (data: AppData, key: MonthKey): MonthRecord => data.months[key] ?? {}

export const salaryFor = (data: AppData, key: MonthKey): number =>
  monthRecord(data, key).salary ?? data.settings.defaultSalary

export const extrasTotal = (rec: MonthRecord): number =>
  (rec.extras ?? []).reduce((s, e) => s + e.amount, 0)

export const incomeFor = (data: AppData, key: MonthKey): number =>
  salaryFor(data, key) + extrasTotal(monthRecord(data, key))

export interface MonthSummary {
  income: number
  salary: number
  extras: number
  expenses: Transaction[]
  totalExpenses: number
  /* Applied this month — principal only, the yields never left the salary. */
  investedThisMonth: number
  /* Everything applied up to this month, yields included. */
  investmentsToDate: Transaction[]
  investedToDate: number
  balance: number
}

export const summarizeMonth = (data: AppData, key: MonthKey): MonthSummary => {
  const expenses: Transaction[] = []
  const investedNow: Transaction[] = []
  const investmentsToDate: Transaction[] = []
  for (const t of data.transactions) {
    const m = getTransactionMonth(t)
    if (t.kind === 'expense') {
      if (m === key) expenses.push(t)
    } else if (m <= key) {
      investmentsToDate.push(t)
      if (m === key) investedNow.push(t)
    }
  }
  const salary = salaryFor(data, key)
  const extras = extrasTotal(monthRecord(data, key))
  const income = salary + extras
  const totalExpenses = sumTotalValue(expenses)
  const investedThisMonth = sumAmount(investedNow)
  return {
    income,
    salary,
    extras,
    expenses,
    totalExpenses,
    investedThisMonth,
    investmentsToDate,
    investedToDate: sumTotalValue(investmentsToDate),
    balance: income - totalExpenses - investedThisMonth,
  }
}

/* Deterministic id so the same recurring item can never be launched twice in one month. */
export const recurringTransactionId = (recurringId: string, month: MonthKey) =>
  `rec-${recurringId}-${month}`

/* Launches the given recurring items into `month`, skipping any already applied there. */
export const launchRecurring = (
  data: AppData,
  month: MonthKey,
  items: RecurringExpense[],
): Change[] => {
  const rec = monthRecord(data, month)
  const applied = new Set(rec.recurringApplied ?? [])
  const pending = items.filter((r) => r.active && !applied.has(r.id))
  if (pending.length === 0) return []

  const changes: Change[] = pending.map((r) => ({
    op: 'putTransaction',
    value: {
      id: recurringTransactionId(r.id, month),
      kind: 'expense',
      type: r.type,
      description: r.description,
      amount: r.amount,
      month,
      /* Dated on the 1st of its own month (noon, so UTC-3 doesn't push it back a day). */
      createdAt: new Date(`${month}-01T12:00:00`).toISOString(),
      recurringId: r.id,
    },
  }))
  changes.push({
    op: 'putMonth',
    key: month,
    value: { ...rec, recurringApplied: [...applied, ...pending.map((r) => r.id)] },
  })
  return changes
}

/* Freezes the salary of the open month, opens the next one and launches the fixed expenses there. */
export const closeMonthChanges = (data: AppData, now: Date = new Date()): Change[] => {
  const current = data.settings.activeMonth
  const next = nextMonthKey(current)
  const currentRec = monthRecord(data, current)
  const changes: Change[] = [
    {
      op: 'putMonth',
      key: current,
      value: { ...currentRec, salary: salaryFor(data, current), closedAt: now.toISOString() },
    },
    { op: 'putSettings', value: { ...data.settings, activeMonth: next } },
  ]
  return [...changes, ...launchRecurring(data, next, data.recurring)]
}

export interface BudgetLine {
  key: string
  label: string
  color: string
  spent: number
  limit: number
  /* spent / limit, 0–∞ */
  ratio: number
}

/* Only categories with a limit set, most consumed first. */
export const budgetLines = (expenses: Transaction[], budgets: Record<string, number>): BudgetLine[] => {
  const spent = new Map<string, number>()
  for (const e of expenses) {
    const k = categoryForType(e.type).key
    spent.set(k, (spent.get(k) ?? 0) + getTotalValue(e))
  }
  return Object.entries(budgets)
    .filter(([, limit]) => limit > 0)
    .map(([key, limit]) => {
      const cat = categoryForType(key)
      const s = spent.get(key) ?? 0
      return { key, label: cat.label, color: cat.color, spent: s, limit, ratio: s / limit }
    })
    .sort((a, b) => b.ratio - a.ratio)
}
