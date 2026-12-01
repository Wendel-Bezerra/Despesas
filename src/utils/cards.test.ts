import { describe, expect, it } from 'vitest'
import { emptyData } from '../data/changes'
import { cardUsed, faturaMonth, faturasFor, openFatura } from './cards'
import { buildInstallments, commitmentsAhead } from './finance'
import type { AppData, CreditCard, Transaction } from '../types'

/* Fecha dia 3, vence dia 10 — a fatura vence no mesmo mês em que fecha. */
const nubank: CreditCard = { id: 'nu', name: 'Nubank', color: '#7a6ff0', closingDay: 3, dueDay: 10, limit: 2000, createdAt: '' }
/* Fecha dia 25, vence dia 5 — a fatura vence no mês seguinte ao fechamento. */
const itau: CreditCard = { id: 'it', name: 'Itaú', color: '#c98a2b', closingDay: 25, dueDay: 5, createdAt: '' }

const base = (over: Partial<AppData> = {}): AppData => {
  const d = emptyData()
  return {
    ...d,
    ...over,
    settings: { ...d.settings, activeMonth: '2026-11', defaultSalary: 5000, cards: [nubank, itau], ...over.settings },
  }
}

const buy = (over: Partial<Transaction>): Transaction => ({
  id: Math.random().toString(36).slice(2),
  kind: 'expense',
  type: 'Lazer',
  amount: 100,
  createdAt: '2026-11-10T12:00:00Z',
  month: '2026-12',
  cardId: 'nu',
  ...over,
})

describe('mês da fatura', () => {
  it('antes do fechamento fica na fatura atual; a partir dele, na seguinte', () => {
    expect(faturaMonth(nubank, '2026-11-02')).toBe('2026-11')
    expect(faturaMonth(nubank, '2026-11-03')).toBe('2026-12')
    expect(faturaMonth(nubank, '2026-11-30')).toBe('2026-12')
  })

  it('vencimento antes do fechamento: paga no mês seguinte ao fechamento', () => {
    expect(faturaMonth(itau, '2026-11-20')).toBe('2026-12')
    expect(faturaMonth(itau, '2026-11-26')).toBe('2027-01')
    expect(faturaMonth(itau, '2026-12-28')).toBe('2027-02')
  })
})

describe('faturas', () => {
  it('soma as compras de cada cartão no mês e marca o vencimento', () => {
    const d = base({
      transactions: [buy({ amount: 300 }), buy({ amount: 200 }), buy({ cardId: 'it', amount: 50 }), buy({ cardId: undefined })],
    })
    const [nu, it] = faturasFor(d, '2026-12')
    expect(nu).toMatchObject({ total: 500, dueDate: '2026-12-10', paid: false })
    expect(nu.items).toHaveLength(2)
    expect(it).toMatchObject({ total: 50, dueDate: '2026-12-05' })
  })

  it('fatura paga deixa de ocupar o limite; parcelas futuras ocupam', () => {
    const parcels = buildInstallments({ kind: 'expense', type: 'Lazer', cardId: 'nu' }, 900, 3, '2026-12', 5, 'g')
    const d = base({ transactions: parcels, months: { '2026-12': { cardsPaid: ['nu'] } } })
    expect(cardUsed(d, nubank, '2026-11')).toBe(600)
    expect(openFatura(d, nubank, '2026-11')?.month).toBe('2027-01')
    expect(faturasFor(d, '2026-12')[0].paid).toBe(true)
  })

  it('compras avulsas no cartão entram nos próximos meses comprometidos', () => {
    const d = base({ transactions: [buy({ amount: 250 })] })
    expect(commitmentsAhead(d, 1)[0]).toMatchObject({ month: '2026-12', cards: 250, total: 250 })
  })
})
