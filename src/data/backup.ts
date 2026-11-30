import { emptyData } from './changes'
import type { AppData, Transaction } from '../types'

export const BACKUP_VERSION = 2

export const serializeBackup = (data: AppData): string =>
  JSON.stringify({ app: 'saldo', version: BACKUP_VERSION, exportedAt: new Date().toISOString(), data }, null, 2)

const isTransaction = (x: unknown): x is Transaction => {
  const t = x as Transaction
  return (
    typeof t === 'object' &&
    t !== null &&
    typeof t.id === 'string' &&
    (t.kind === 'expense' || t.kind === 'investment') &&
    typeof t.amount === 'number' &&
    typeof t.createdAt === 'string'
  )
}

/* Accepts the full backup and also the plain transaction list the old JSON export produced. */
export const parseBackup = (text: string): AppData => {
  const raw = JSON.parse(text) as unknown
  const base = emptyData()

  if (Array.isArray(raw)) {
    if (!raw.every(isTransaction)) throw new Error('Arquivo com lançamentos inválidos')
    return { ...base, transactions: raw }
  }

  const wrapped = raw as { app?: string; data?: Partial<AppData> }
  if (wrapped?.app !== 'saldo' || !wrapped.data) throw new Error('Não é um backup do Saldo')
  const d = wrapped.data
  const transactions = d.transactions ?? []
  if (!transactions.every(isTransaction)) throw new Error('Arquivo com lançamentos inválidos')
  return {
    settings: { ...base.settings, ...d.settings, budgets: d.settings?.budgets ?? {} },
    transactions,
    months: d.months ?? {},
    recurring: d.recurring ?? [],
    goals: d.goals ?? [],
  }
}
