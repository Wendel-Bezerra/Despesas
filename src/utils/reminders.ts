import type { AppData, Transaction } from '../types'
import { billsFor, todayISO } from './finance'
import { formatCurrency } from './format'
import { getTransactionMonth } from './months'

export type ReminderUrgency = 'overdue' | 'today' | 'tomorrow'

export interface DueBill {
  tx: Transaction
  urgency: ReminderUrgency
  /* Days until due; negative when late */
  days: number
}

export interface Reminder {
  title: string
  body: string
  bills: DueBill[]
}

const ORDER: ReminderUrgency[] = ['overdue', 'today', 'tomorrow']

/* Unpaid bills of the open month that are late, due today or due tomorrow — most urgent first.
   Only the open month: bills of closed months are history, future months are not actionable yet. */
export const dueBills = (data: AppData, today: string = todayISO()): DueBill[] => {
  const month = data.settings.activeMonth
  const expenses = data.transactions.filter(
    (t) => t.kind === 'expense' && getTransactionMonth(t) === month,
  )
  const out: DueBill[] = []
  for (const b of billsFor(expenses, today)) {
    if (b.status === 'paid' || b.days > 1) continue
    out.push({ tx: b.tx, days: b.days, urgency: b.days < 0 ? 'overdue' : b.days === 0 ? 'today' : 'tomorrow' })
  }
  return out
}

const billName = (t: Transaction): string => t.description?.trim() || t.type

const headline = (urgency: ReminderUrgency, n: number): string => {
  const one = n === 1
  if (urgency === 'overdue') return one ? '1 conta atrasada' : `${n} contas atrasadas`
  const when = urgency === 'today' ? 'hoje' : 'amanhã'
  return one ? `1 conta vence ${when}` : `${n} contas vencem ${when}`
}

/* Long lists would be cut by the system anyway; name a few and count the rest. */
const MAX_NAMED = 4

const listBills = (bills: DueBill[]): string => {
  const named = bills.slice(0, MAX_NAMED).map((b) => `${billName(b.tx)} (${formatCurrency(b.tx.amount)})`)
  const rest = bills.length - named.length
  return rest > 0 ? `${named.join(', ')} e mais ${rest}` : named.join(', ')
}

/* One line per urgency: "2 contas vencem hoje: Aluguel (R$ 1.200,00), Internet (R$ 99,90)" */
export const reminderLines = (bills: DueBill[]): string[] =>
  ORDER.map((u) => bills.filter((b) => b.urgency === u))
    .filter((group) => group.length > 0)
    .map((group) => `${headline(group[0].urgency, group.length)}: ${listBills(group)}`)

/* The notification to show, or null when nothing is due. */
export const buildReminder = (data: AppData, today: string = todayISO()): Reminder | null => {
  const bills = dueBills(data, today)
  if (bills.length === 0) return null
  const groups = ORDER.filter((u) => bills.some((b) => b.urgency === u))
  /* A single urgency fits in the title; mixed ones get a neutral title and one line each. */
  if (groups.length === 1) {
    return { title: headline(groups[0], bills.length), body: listBills(bills), bills }
  }
  return {
    title: `${bills.length} contas pedem atenção`,
    body: reminderLines(bills).join('\n'),
    bills,
  }
}
