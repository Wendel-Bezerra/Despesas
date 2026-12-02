import type { CustomCategory } from './utils/categories'

export type TransactionKind = 'expense' | 'investment'

export type View = 'dashboard' | 'despesas' | 'investimentos' | 'metas' | 'relatorios' | 'ajustes'

/* 'YYYY-MM' — sortable lexically, locale-independent */
export type MonthKey = string

export interface YieldEntry {
  id: string
  amount: number
  createdAt: string
  /* Open month when it was recorded (missing on old records) */
  month?: MonthKey
  /* Credited by itself when `fromMonth` was closed, at the rate below (% per month) */
  auto?: boolean
  fromMonth?: MonthKey
  rate?: number
  /* Set when that rate came from a % of the CDI (e.g. 102) */
  cdiPercent?: number
  /* Days of fromMonth the money was invested, when it was less than all of them */
  days?: number
  monthDays?: number
}

/* Money taken back out of an investment. It returns to the balance of the month it happened in. */
export interface Withdrawal {
  id: string
  amount: number
  createdAt: string
  month: MonthKey
}

/* One parcel of a purchase split across months ("3x de R$ 100"). */
export interface Installment {
  /* Shared by every parcel of the same purchase. */
  group: string
  /* 1-based */
  index: number
  count: number
}

/* How an expense was paid. 'credito' with a cardId goes on that card's fatura. */
export type PaymentMethod = 'pix' | 'debito' | 'credito' | 'dinheiro' | 'boleto'

export interface Transaction {
  id: string
  kind: TransactionKind
  type: string
  amount: number
  createdAt: string
  /* The month whose salary this came out of. Falls back to createdAt month for legacy records. */
  month?: MonthKey
  description?: string
  /* Investments only — accumulated yield entries */
  yields?: YieldEntry[]
  /* Investments only — expected return in % per month */
  rate?: number
  /* Investments only — return as a % of the CDI (e.g. 102). Takes the place of `rate`. */
  cdiPercent?: number
  /* Investments only — money taken back out */
  withdrawals?: Withdrawal[]
  /* Investments only — the goal this money is saved for */
  goalId?: string
  /* Set when generated from a RecurringExpense */
  recurringId?: string
  /* Expenses only — one parcel of a split purchase */
  installment?: Installment
  /* Expenses only — 'YYYY-MM-DD'. Bills with a due date can be marked as paid. */
  dueDate?: string
  paid?: boolean
  /* Expenses only — bought on this credit card. `month` is then the month the fatura is due. */
  cardId?: string
  /* Expenses only — Pix, débito, crédito… Missing on records made before it existed. */
  method?: PaymentMethod
}

export interface IncomeEntry {
  id: string
  description: string
  amount: number
}

/* Per-month facts. A closed month keeps its salary snapshot so later raises don't rewrite history. */
export interface MonthRecord {
  salary?: number
  extras?: IncomeEntry[]
  closedAt?: string
  /* Recurring ids already launched in this month — deleting the generated expense must not resurrect it. */
  recurringApplied?: string[]
  /* Credit cards whose fatura due this month was paid */
  cardsPaid?: string[]
}

export interface CreditCard {
  id: string
  name: string
  color: string
  /* Purchases on or after this day go to the next fatura */
  closingDay: number
  dueDay: number
  limit?: number
  createdAt: string
}

export interface RecurringExpense {
  id: string
  description: string
  /* Category label, same as Transaction.type */
  type: string
  amount: number
  active: boolean
  createdAt: string
  /* Day of the month the bill is due (1–31). Launched expenses get a dueDate from it. */
  dueDay?: number
  method?: PaymentMethod
}

/* Something to save for. Progress is the value of the investments linked by goalId. */
export interface Goal {
  id: string
  name: string
  /* 'emergency': the target follows the average monthly spending × `months`. */
  kind: 'custom' | 'emergency'
  target: number
  /* Emergency only — how many months of spending to cover */
  months?: number
  /* 'YYYY-MM' — when the money should be there */
  deadline?: MonthKey
  createdAt: string
}

export interface Settings {
  activeMonth: MonthKey
  /* Salary for months with no explicit record */
  defaultSalary: number
  /* Monthly limit per category key */
  budgets: Record<string, number>
  /* Categories the user created */
  customCategories?: CustomCategory[]
  /* Built-in category keys the user doesn't use — hidden from the pickers */
  hiddenCategories?: string[]
  cards?: CreditCard[]
  /* CDI in % per year, typed by the user. Needed by investments that pay a % of the CDI. */
  cdiAnnual?: number
}

export interface AppData {
  settings: Settings
  transactions: Transaction[]
  months: Record<MonthKey, MonthRecord>
  recurring: RecurringExpense[]
  goals: Goal[]
}

/* Atomic unit of persistence — both backends apply the same list. */
export type Change =
  | { op: 'putTransaction'; value: Transaction }
  | { op: 'deleteTransaction'; id: string }
  | { op: 'putMonth'; key: MonthKey; value: MonthRecord }
  | { op: 'deleteMonth'; key: MonthKey }
  | { op: 'putSettings'; value: Settings }
  | { op: 'putRecurring'; value: RecurringExpense }
  | { op: 'deleteRecurring'; id: string }
  | { op: 'putGoal'; value: Goal }
  | { op: 'deleteGoal'; id: string }

export type ExportFormat = 'csv' | 'json'
