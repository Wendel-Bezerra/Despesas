import { faturaMonth } from './cards'
import { categoryLabel } from './categories'
import { dateInputToISO } from './months'
import { isPaymentMethod } from './payment'
import type { CreditCard, PaymentMethod, Transaction } from '../types'

/* The last method used is the likeliest next one — remembered per device. */
const METHOD_KEY = 'saldo:lastMethod'

export const lastMethod = (): PaymentMethod => {
  try {
    const v = window.localStorage.getItem(METHOD_KEY)
    return isPaymentMethod(v) ? v : 'pix'
  } catch {
    return 'pix'
  }
}

export const rememberMethod = (m: PaymentMethod) => {
  try {
    window.localStorage.setItem(METHOD_KEY, m)
  } catch {
    /* Private mode: the choice just isn't remembered. */
  }
}

/* A single (not split) expense. On a registered card it carries the month its fatura is due;
   otherwise `addTransaction` stamps the open month. */
export const buildExpense = (f: {
  description: string
  amount: number
  category: string
  method: PaymentMethod
  card?: CreditCard
  /* 'YYYY-MM-DD' */
  date: string
}): Transaction => ({
  id: crypto.randomUUID(),
  kind: 'expense',
  type: categoryLabel(f.category),
  description: f.description.trim(),
  amount: f.amount,
  createdAt: dateInputToISO(f.date),
  method: f.method,
  ...(f.card ? { cardId: f.card.id, month: faturaMonth(f.card, f.date) } : {}),
})
