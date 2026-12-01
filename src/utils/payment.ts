import { normalize } from './categories'
import { getTotalValue } from './totals'
import type { CreditCard, PaymentMethod, Transaction } from '../types'

export interface PaymentInfo {
  key: PaymentMethod
  label: string
  icon: string
  color: string
}

export const PAYMENT_METHODS: PaymentInfo[] = [
  { key: 'pix', label: 'Pix', icon: '◇', color: '#2fb3a4' },
  { key: 'credito', label: 'Crédito', icon: '▭', color: '#7a6ff0' },
  { key: 'debito', label: 'Débito', icon: '▬', color: '#3a8fd9' },
  { key: 'dinheiro', label: 'Dinheiro', icon: '◎', color: '#5fa050' },
  { key: 'boleto', label: 'Boleto', icon: '▤', color: '#c98a2b' },
]

/* Older records were saved before the field existed. */
export const UNKNOWN_PAYMENT = { key: 'none', label: 'Não informado', icon: '·', color: '#9aa0aa' } as const

const byKey = new Map(PAYMENT_METHODS.map((m) => [m.key, m]))

export const isPaymentMethod = (v: unknown): v is PaymentMethod =>
  typeof v === 'string' && byKey.has(v as PaymentMethod)

/* A purchase on a registered card is credit even when the field is missing. */
export const paymentOf = (t: Pick<Transaction, 'method' | 'cardId'>): PaymentMethod | undefined =>
  t.cardId ? 'credito' : t.method

export const paymentInfo = (key: PaymentMethod | undefined) =>
  (key && byKey.get(key)) || UNKNOWN_PAYMENT

/* 'Pix', 'Crédito · Nubank', or '' for older records. */
export const paymentLabel = (
  t: Pick<Transaction, 'method' | 'cardId'>,
  cards: CreditCard[] = [],
): string => {
  const key = paymentOf(t)
  if (!key) return ''
  const card = t.cardId ? cards.find((c) => c.id === t.cardId) : undefined
  return card ? `Crédito · ${card.name}` : paymentInfo(key).label
}

export interface PaymentSlice {
  key: PaymentMethod | 'none'
  label: string
  color: string
  amount: number
  count: number
  /* Share of the total, 0–100 */
  pct: number
}

/* Spending per payment method, in the fixed order of PAYMENT_METHODS, "Não informado" last. */
export const paymentBreakdown = (expenses: Transaction[]): PaymentSlice[] => {
  const totals = new Map<string, { amount: number; count: number }>()
  for (const e of expenses) {
    const key = paymentOf(e) ?? 'none'
    const cur = totals.get(key) ?? { amount: 0, count: 0 }
    totals.set(key, { amount: cur.amount + getTotalValue(e), count: cur.count + 1 })
  }
  const total = [...totals.values()].reduce((s, v) => s + v.amount, 0)
  return [...PAYMENT_METHODS, UNKNOWN_PAYMENT]
    .filter((m) => totals.has(m.key))
    .map((m) => {
      const { amount, count } = totals.get(m.key) as { amount: number; count: number }
      return {
        key: m.key,
        label: m.label,
        color: m.color,
        amount,
        count,
        pct: total > 0 ? (amount / total) * 100 : 0,
      }
    })
}

/* What Brazilian bank statements write next to each kind of payment. */
const HINTS: Array<[PaymentMethod, RegExp]> = [
  ['pix', /\bpix\b/],
  ['boleto', /\bboleto\b|\bpagamento de titulo\b|\bpag(to)? tit/],
  ['dinheiro', /\bsaque\b/],
  ['debito', /\bdebito\b|\bcompra cartao\b|\bcartao deb|\belo deb|\bvisa electron\b|\bmaestro\b/],
  ['credito', /\bcredito\b/],
]

/* Best guess from a statement line; undefined when nothing gives it away. */
export const guessPayment = (description: string): PaymentMethod | undefined => {
  const d = normalize(description)
  return HINTS.find(([, re]) => re.test(d))?.[0]
}
