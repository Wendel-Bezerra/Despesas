export type TransactionKind = 'expense' | 'investment'

export type View = 'dashboard' | 'despesas' | 'investimentos' | 'relatorios' | 'ajustes'

/* 'YYYY-MM' — sortable lexically, locale-independent */
export type MonthKey = string

export interface YieldEntry {
  id: string
  amount: number
  createdAt: string
}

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
  /* Set when generated from a RecurringExpense */
  recurringId?: string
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
}

export interface RecurringExpense {
  id: string
  description: string
  /* Category label, same as Transaction.type */
  type: string
  amount: number
  active: boolean
  createdAt: string
}

export interface Settings {
  activeMonth: MonthKey
  /* Salary for months with no explicit record */
  defaultSalary: number
  /* Monthly limit per category key */
  budgets: Record<string, number>
}

export interface AppData {
  settings: Settings
  transactions: Transaction[]
  months: Record<MonthKey, MonthRecord>
  recurring: RecurringExpense[]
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

export type ExportFormat = 'csv' | 'json'
