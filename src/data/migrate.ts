import { emptyData } from './changes'
import { getTransactionMonth } from '../utils/months'
import type { AppData, MonthRecord, Transaction } from '../types'

export const STORE_KEY = 'saldo:v2'

/* Keys written by the first versions of the app (one global salary, no month records). */
export const LEGACY_KEYS = {
  transactions: 'expense-tracker:transactions',
  activeMonth: 'expense-tracker:active-month',
  salary: 'expense-tracker:salary',
  expenses: 'expense-tracker:expenses',
} as const

type Read = (key: string) => string | null

const readJSON = <T>(read: Read, key: string): T | undefined => {
  try {
    const raw = read(key)
    return raw ? (JSON.parse(raw) as T) : undefined
  } catch {
    return undefined
  }
}

/* The old app applied today's salary to every month. Freezing it on each month that
   already has records keeps the history showing exactly what it showed before. */
export const migrateLegacy = (read: Read): AppData | null => {
  const txs = readJSON<Transaction[]>(read, LEGACY_KEYS.transactions)
  const oldest = readJSON<Array<Omit<Transaction, 'kind'>>>(read, LEGACY_KEYS.expenses)
  const salary = readJSON<number>(read, LEGACY_KEYS.salary)
  const activeMonth = readJSON<string>(read, LEGACY_KEYS.activeMonth)

  const transactions: Transaction[] =
    txs && txs.length > 0
      ? txs
      : (oldest ?? []).map((t) => ({ ...t, kind: 'expense' as const }))

  if (transactions.length === 0 && !salary && !activeMonth) return null

  const base = emptyData()
  const settings = {
    ...base.settings,
    activeMonth: activeMonth ?? base.settings.activeMonth,
    defaultSalary: typeof salary === 'number' ? salary : 0,
  }

  const months: Record<string, MonthRecord> = {}
  for (const t of transactions) {
    const m = getTransactionMonth(t)
    if (m < settings.activeMonth) months[m] = { salary: settings.defaultSalary }
  }

  return { ...base, settings, transactions, months }
}

/* Current store first; legacy keys only when the new store was never written. */
export const loadLocal = (read: Read): AppData | null => {
  const current = readJSON<AppData>(read, STORE_KEY)
  if (current) return { ...emptyData(), ...current }
  return migrateLegacy(read)
}
