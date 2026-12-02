import type { MonthKey } from '../types'
export type { MonthKey }

export const monthKey = (d: Date): MonthKey =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`

export const currentMonthKey = (): MonthKey => monthKey(new Date())

const parseMonthKey = (key: MonthKey): { year: number; month: number } => {
  const [y, m] = key.split('-').map(Number)
  return { year: y, month: m }
}

export const shiftMonthKey = (key: MonthKey, delta: number): MonthKey => {
  const { year, month } = parseMonthKey(key)
  /* Date constructor: month is 0-indexed; (month - 1 + delta) handles wraparound */
  const d = new Date(year, month - 1 + delta, 1)
  return monthKey(d)
}

export const nextMonthKey = (key: MonthKey): MonthKey => shiftMonthKey(key, 1)
export const prevMonthKey = (key: MonthKey): MonthKey => shiftMonthKey(key, -1)

const monthFormatter = new Intl.DateTimeFormat('pt-BR', {
  month: 'long',
  year: 'numeric',
})

export const formatMonthLabel = (key: MonthKey): string => {
  const { year, month } = parseMonthKey(key)
  return monthFormatter.format(new Date(year, month - 1, 1))
}

const shortFormatter = new Intl.DateTimeFormat('pt-BR', { month: 'short' })

/* 'jul' — used as the x-axis label on the trend chart */
export const formatMonthShort = (key: MonthKey): string => {
  const { year, month } = parseMonthKey(key)
  const label = shortFormatter.format(new Date(year, month - 1, 1)).replace('.', '')
  return label.charAt(0).toUpperCase() + label.slice(1)
}

/* The `count` months ending at `key`, oldest first. */
export const monthWindow = (key: MonthKey, count: number): MonthKey[] =>
  Array.from({ length: count }, (_, i) => shiftMonthKey(key, i - (count - 1)))

/* Extract the month key from a transaction — falls back to createdAt for legacy records */
export const getTransactionMonth = (
  tx: { month?: string; createdAt: string },
): MonthKey => tx.month ?? monthKey(new Date(tx.createdAt))

/* 'YYYY-MM-DD' in local time — `toISOString` would shift the day in UTC-3. */
export const toDateInput = (d: Date): string => {
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

/* Noon avoids the date drifting a day when the ISO string is read back. */
export const dateInputToISO = (dateInput: string): string =>
  new Date(`${dateInput}T12:00:00`).toISOString()
