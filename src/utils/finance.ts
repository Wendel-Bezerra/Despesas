import { categoryForType } from './categories'
import { getTransactionMonth, monthWindow, nextMonthKey, prevMonthKey, shiftMonthKey } from './months'
import { effectiveRate, isCdiLinked, monthYield } from './investments'
import { getTotalValue, sumAmount, sumTotalValue, valueAt } from './totals'
import type {
  AppData,
  Change,
  Goal,
  MonthKey,
  MonthRecord,
  RecurringExpense,
  Transaction,
  YieldEntry,
} from '../types'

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
  /* Taken back out of investments this month — it returns to the balance. */
  withdrawn: number
  balance: number
  /* Share of the income that wasn't spent (invested money counts as saved). null without income. */
  savingsRate: number | null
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
  const withdrawn = withdrawnIn(data.transactions, key)
  return {
    income,
    salary,
    extras,
    expenses,
    totalExpenses,
    investedThisMonth,
    investmentsToDate,
    investedToDate: investmentsToDate.reduce((s, t) => s + valueAt(t, key), 0),
    withdrawn,
    balance: income + withdrawn - totalExpenses - investedThisMonth,
    savingsRate: income > 0 ? ((income - totalExpenses) / income) * 100 : null,
  }
}

export const withdrawnIn = (transactions: Transaction[], key: MonthKey): number => {
  let total = 0
  for (const t of transactions) {
    for (const w of t.withdrawals ?? []) if (w.month === key) total += w.amount
  }
  return total
}

/* '2026-11' + day 31 → '2026-11-30': clamps to the last day of short months. */
export const dateInMonth = (month: MonthKey, day: number): string => {
  const [y, m] = month.split('-').map(Number)
  const last = new Date(y, m, 0).getDate()
  return `${month}-${String(Math.min(Math.max(1, day), last)).padStart(2, '0')}`
}

/* Splits `total` into `count` parcels, one per month from `firstMonth`. The leftover cents go to
   the first parcel, so the parcels always add up to exactly the total. */
export const buildInstallments = (
  base: Omit<Transaction, 'id' | 'amount' | 'month' | 'createdAt' | 'installment'>,
  total: number,
  count: number,
  firstMonth: MonthKey,
  day: number,
  group: string = crypto.randomUUID(),
): Transaction[] => {
  const cents = Math.round(total * 100)
  const each = Math.floor(cents / count)
  return Array.from({ length: count }, (_, i) => {
    const month = shiftMonthKey(firstMonth, i)
    return {
      ...base,
      id: `${group}-${i + 1}`,
      amount: (i === 0 ? cents - each * (count - 1) : each) / 100,
      month,
      createdAt: new Date(`${dateInMonth(month, day)}T12:00:00`).toISOString(),
      installment: { group, index: i + 1, count },
    }
  })
}

export const installmentGroup = (data: AppData, group: string): Transaction[] =>
  data.transactions.filter((t) => t.installment?.group === group)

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
      ...(r.method ? { method: r.method } : {}),
      ...(r.dueDay ? { dueDate: dateInMonth(month, r.dueDay), paid: false } : {}),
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
/*
  Turn of the month: every investment that existed during `month` and has a monthly rate (fixed, or
  a % of the CDI in settings) earns it
  on its value at that moment. Money applied on the last day still earns the full month — the user
  asked for it that way. The entry id is fixed per month, so closing twice can't pay twice.
*/
export const monthlyYieldChanges = (data: AppData, month: MonthKey, now: Date = new Date()): Change[] => {
  const cdiAnnual = data.settings.cdiAnnual
  const credited = nextMonthKey(month)
  const changes: Change[] = []
  for (const t of data.transactions) {
    if (t.kind !== 'investment' || getTransactionMonth(t) > month) continue
    const id = `auto-${month}`
    if (t.yields?.some((y) => y.id === id)) continue
    const { amount, days, monthDays } = monthYield(t, month, cdiAnnual)
    if (amount <= 0) continue
    const entry: YieldEntry = {
      id,
      amount,
      createdAt: now.toISOString(),
      month: credited,
      auto: true,
      fromMonth: month,
      /* The monthly rate actually used — a later CDI change must not rewrite history. */
      rate: isCdiLinked(t) ? Math.round(effectiveRate(t, cdiAnnual) * 1e4) / 1e4 : t.rate,
      ...(isCdiLinked(t) ? { cdiPercent: t.cdiPercent } : {}),
      ...(days < monthDays ? { days, monthDays } : {}),
    }
    changes.push({ op: 'putTransaction', value: { ...t, yields: [...(t.yields ?? []), entry] } })
  }
  return changes
}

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
  return [
    ...changes,
    ...monthlyYieldChanges(data, current, now),
    ...launchRecurring(data, next, data.recurring),
  ]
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

/* 'YYYY-MM-DD' in local time. */
export const todayISO = (now: Date = new Date()): string => {
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`
}

export type BillStatus = 'paid' | 'overdue' | 'today' | 'soon' | 'later'

export interface Bill {
  tx: Transaction
  status: BillStatus
  /* Days until due; negative when late */
  days: number
}

const DAY = 86_400_000

export const billStatus = (t: Transaction, today: string): Bill => {
  const due = new Date(`${t.dueDate}T12:00:00`).getTime()
  const days = Math.round((due - new Date(`${today}T12:00:00`).getTime()) / DAY)
  const status: BillStatus = t.paid
    ? 'paid'
    : days < 0
      ? 'overdue'
      : days === 0
        ? 'today'
        : days <= 5
          ? 'soon'
          : 'later'
  return { tx: t, status, days }
}

/* Expenses of the month that have a due date: unpaid first (most urgent on top), paid last. */
export const billsFor = (expenses: Transaction[], today: string = todayISO()): Bill[] =>
  expenses
    .filter((t) => t.dueDate)
    .map((t) => billStatus(t, today))
    .sort((a, b) => Number(a.status === 'paid') - Number(b.status === 'paid') || a.days - b.days)

export interface Commitment {
  month: MonthKey
  income: number
  installments: number
  fixed: number
  /* One-off card purchases already sitting in that fatura */
  cards: number
  total: number
}

/* What the next `count` months already owe: parcels already launched there, plus the active fixed
   expenses that will launch when each month opens. */
export const commitmentsAhead = (data: AppData, count = 3): Commitment[] => {
  const from = data.settings.activeMonth
  return Array.from({ length: count }, (_, i) => {
    const month = shiftMonthKey(from, i + 1)
    let installments = 0
    let launchedFixed = 0
    let cards = 0
    for (const t of data.transactions) {
      if (t.kind !== 'expense' || getTransactionMonth(t) !== month) continue
      if (t.installment) installments += t.amount
      else if (t.recurringId) launchedFixed += t.amount
      else if (t.cardId) cards += t.amount
    }
    const applied = new Set(monthRecord(data, month).recurringApplied ?? [])
    const pendingFixed = data.recurring
      .filter((r) => r.active && !applied.has(r.id))
      .reduce((s, r) => s + r.amount, 0)
    const fixed = launchedFixed + pendingFixed
    return {
      month,
      income: incomeFor(data, month),
      installments,
      fixed,
      cards,
      total: installments + fixed + cards,
    }
  })
}

/* Average monthly spending over the last `count` months that have any expense, up to `upTo`. */
export const averageMonthlyExpenses = (data: AppData, upTo: MonthKey, count = 3): number => {
  const totals = new Map<MonthKey, number>()
  for (const t of data.transactions) {
    if (t.kind !== 'expense') continue
    const m = getTransactionMonth(t)
    if (m <= upTo) totals.set(m, (totals.get(m) ?? 0) + t.amount)
  }
  const recent = [...totals.entries()].sort(([a], [b]) => b.localeCompare(a)).slice(0, count)
  if (recent.length === 0) return 0
  return recent.reduce((s, [, v]) => s + v, 0) / recent.length
}

export const EMERGENCY_MONTHS = 6

/* The open month is still filling up, so it only counts while there's no closed month to go on. */
export const typicalMonthlyExpenses = (data: AppData): number => {
  const active = data.settings.activeMonth
  return averageMonthlyExpenses(data, prevMonthKey(active)) || averageMonthlyExpenses(data, active)
}

/* Emergency goals follow the spending; the stored target is the fallback while there's no history. */
export const goalTarget = (goal: Goal, data: AppData): number => {
  if (goal.kind !== 'emergency') return goal.target
  const avg = typicalMonthlyExpenses(data)
  return avg > 0 ? avg * (goal.months ?? EMERGENCY_MONTHS) : goal.target
}

export interface GoalProgress {
  goal: Goal
  target: number
  saved: number
  /* 0–1, capped */
  ratio: number
  /* Months left until the deadline, counting the open one; null without a deadline */
  monthsLeft: number | null
  /* How much to put away each month to make the deadline; null without a deadline or when done */
  perMonth: number | null
  done: boolean
}

export const goalProgress = (goal: Goal, data: AppData): GoalProgress => {
  const target = goalTarget(goal, data)
  const saved = data.transactions
    .filter((t) => t.kind === 'investment' && t.goalId === goal.id)
    .reduce((s, t) => s + getTotalValue(t), 0)
  const done = target > 0 && saved >= target
  let monthsLeft: number | null = null
  if (goal.deadline) {
    const [ay, am] = data.settings.activeMonth.split('-').map(Number)
    const [dy, dm] = goal.deadline.split('-').map(Number)
    monthsLeft = Math.max(0, (dy - ay) * 12 + (dm - am) + 1)
  }
  const missing = Math.max(0, target - saved)
  return {
    goal,
    target,
    saved,
    ratio: target > 0 ? Math.min(1, saved / target) : 0,
    monthsLeft,
    perMonth: monthsLeft !== null && !done ? missing / Math.max(1, monthsLeft) : null,
    done,
  }
}

export interface CashFlowPoint {
  month: MonthKey
  income: number
  expenses: number
  invested: number
  savingsRate: number | null
}

/* Income, spending and saving for the `count` months ending at `key`, oldest first. */
export const cashFlow = (data: AppData, key: MonthKey, count = 6): CashFlowPoint[] =>
  monthWindow(key, count).map((month) => {
    const s = summarizeMonth(data, month)
    /* Before you started using the app there's nothing to compare — don't draw a salary there. */
    const empty =
      s.expenses.length === 0 && s.investedThisMonth === 0 && !data.months[month] && month !== key
    return {
      month,
      income: empty ? 0 : s.income,
      expenses: s.totalExpenses,
      invested: s.investedThisMonth,
      savingsRate: empty ? null : s.savingsRate,
    }
  })
