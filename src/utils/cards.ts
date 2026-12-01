import { dateInMonth, monthRecord } from './finance'
import { getTransactionMonth, shiftMonthKey } from './months'
import type { AppData, CreditCard, MonthKey, Transaction } from '../types'

/* The month whose fatura a purchase made on `date` ('YYYY-MM-DD') is paid in.
   On or after the closing day it rolls to the next fatura; if the due day comes before the closing
   day in the calendar, the fatura is paid the month after it closes. */
export const faturaMonth = (card: CreditCard, date: string): MonthKey => {
  const month = date.slice(0, 7)
  const day = Number(date.slice(8, 10))
  const closes = day >= card.closingDay ? shiftMonthKey(month, 1) : month
  return card.dueDay > card.closingDay ? closes : shiftMonthKey(closes, 1)
}

export interface Fatura {
  card: CreditCard
  month: MonthKey
  items: Transaction[]
  total: number
  dueDate: string
  paid: boolean
}

export const cardById = (data: AppData, id?: string): CreditCard | undefined =>
  id ? (data.settings.cards ?? []).find((c) => c.id === id) : undefined

/* Each card's fatura due in `month` — only cards with something on it. */
export const faturasFor = (data: AppData, month: MonthKey): Fatura[] => {
  const paid = new Set(monthRecord(data, month).cardsPaid ?? [])
  return (data.settings.cards ?? [])
    .map((card) => {
      const items = data.transactions.filter(
        (t) => t.kind === 'expense' && t.cardId === card.id && getTransactionMonth(t) === month,
      )
      return {
        card,
        month,
        items,
        total: items.reduce((s, t) => s + t.amount, 0),
        dueDate: dateInMonth(month, card.dueDay),
        paid: paid.has(card.id),
      }
    })
    .filter((f) => f.items.length > 0)
}

/* What's still owed on the card: every fatura from `from` on that hasn't been paid.
   Future parcels count — they hold the limit just like on the real card. */
export const cardUsed = (data: AppData, card: CreditCard, from: MonthKey): number => {
  let used = 0
  for (const t of data.transactions) {
    if (t.kind !== 'expense' || t.cardId !== card.id) continue
    const m = getTransactionMonth(t)
    if (m < from) continue
    if ((monthRecord(data, m).cardsPaid ?? []).includes(card.id)) continue
    used += t.amount
  }
  return used
}

/* Next fatura that isn't paid yet, from the open month on. */
export const openFatura = (data: AppData, card: CreditCard, from: MonthKey): Fatura | null => {
  for (let i = 0; i < 24; i++) {
    const f = faturasFor(data, shiftMonthKey(from, i)).find((x) => x.card.id === card.id)
    if (f && !f.paid) return f
  }
  return null
}
