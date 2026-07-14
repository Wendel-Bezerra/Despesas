export type TransactionKind = 'expense' | 'investment'

export type View = 'dashboard' | 'despesas' | 'investimentos' | 'relatorios' | 'ajustes'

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
  /* 'YYYY-MM' — set on expenses, undefined for investments. Falls back to createdAt month for legacy records. */
  month?: string
  /* Optional free-text note shown under the type in the list */
  description?: string
  /* Only meaningful for investments — accumulated yield entries */
  yields?: YieldEntry[]
  /* Only meaningful for investments — expected return in % per month */
  rate?: number
}

/* Backwards compat — old code may still import Expense */
export type Expense = Transaction

export type ExportFormat = 'csv' | 'json'
