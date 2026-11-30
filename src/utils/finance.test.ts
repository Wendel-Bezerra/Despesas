import { describe, expect, it } from 'vitest'
import { applyChanges, emptyData } from '../data/changes'
import {
  budgetLines,
  closeMonthChanges,
  incomeFor,
  launchRecurring,
  recurringTransactionId,
  summarizeMonth,
} from './finance'
import type { AppData, RecurringExpense, Transaction } from '../types'

const NOW = new Date('2026-11-30T12:00:00Z')

const base = (over: Partial<AppData> = {}): AppData => {
  const d = emptyData()
  return { ...d, ...over, settings: { ...d.settings, activeMonth: '2026-11', defaultSalary: 5000, ...over.settings } }
}

const tx = (over: Partial<Transaction>): Transaction => ({
  id: Math.random().toString(36).slice(2),
  kind: 'expense',
  type: 'Moradia',
  amount: 100,
  createdAt: '2026-11-10T12:00:00Z',
  month: '2026-11',
  ...over,
})

const aluguel: RecurringExpense = {
  id: 'r1',
  description: 'Aluguel',
  type: 'Moradia',
  amount: 1500,
  active: true,
  createdAt: '2026-10-01T12:00:00Z',
}

describe('renda e saldo', () => {
  it('mês sem registro usa o salário padrão; extras somam', () => {
    const d = base({ months: { '2026-11': { extras: [{ id: 'e', description: '13º', amount: 2500 }] } } })
    expect(incomeFor(d, '2026-10')).toBe(5000)
    expect(incomeFor(d, '2026-11')).toBe(7500)
  })

  it('saldo = renda − despesas − aporte do mês; rendimento não sai do salário', () => {
    const d = base({
      transactions: [
        tx({ amount: 1200 }),
        tx({ kind: 'investment', type: 'Renda Fixa', amount: 800, yields: [{ id: 'y', amount: 50, createdAt: '' }] }),
        tx({ kind: 'investment', type: 'Renda Fixa', amount: 1000, month: '2026-10' }),
        tx({ amount: 999, month: '2026-10' }),
      ],
    })
    const s = summarizeMonth(d, '2026-11')
    expect(s.totalExpenses).toBe(1200)
    expect(s.investedThisMonth).toBe(800)
    expect(s.balance).toBe(5000 - 1200 - 800)
    /* carteira acumulada: 800 + 50 de rendimento + 1000 do mês anterior */
    expect(s.investedToDate).toBe(1850)
  })
})

describe('fechar mês', () => {
  it('congela o salário do mês fechado: aumento depois não reescreve o histórico', () => {
    let d = base()
    d = applyChanges(d, closeMonthChanges(d, NOW))
    expect(d.settings.activeMonth).toBe('2026-12')
    expect(d.months['2026-11'].salary).toBe(5000)
    expect(d.months['2026-11'].closedAt).toBe(NOW.toISOString())

    d = applyChanges(d, [{ op: 'putSettings', value: { ...d.settings, defaultSalary: 6000 } }])
    expect(incomeFor(d, '2026-11')).toBe(5000)
    expect(incomeFor(d, '2026-12')).toBe(6000)
  })

  it('lança as despesas fixas ativas no mês que abre', () => {
    const pausada = { ...aluguel, id: 'r2', description: 'Academia', active: false }
    let d = base({ recurring: [aluguel, pausada] })
    d = applyChanges(d, closeMonthChanges(d, NOW))
    const dec = summarizeMonth(d, '2026-12')
    expect(dec.expenses).toHaveLength(1)
    expect(dec.expenses[0].id).toBe(recurringTransactionId('r1', '2026-12'))
    expect(dec.totalExpenses).toBe(1500)
    expect(new Date(dec.expenses[0].createdAt).getDate()).toBe(1)
  })
})

describe('despesas fixas', () => {
  it('não lança duas vezes no mesmo mês, mesmo depois de apagar o lançamento', () => {
    let d = base({ recurring: [aluguel] })
    d = applyChanges(d, launchRecurring(d, '2026-11', [aluguel]))
    expect(d.transactions).toHaveLength(1)

    d = applyChanges(d, [{ op: 'deleteTransaction', id: d.transactions[0].id }])
    expect(launchRecurring(d, '2026-11', [aluguel])).toEqual([])
  })
})

describe('orçamento', () => {
  it('mostra só categorias com limite, mais consumidas primeiro', () => {
    const lines = budgetLines(
      [tx({ type: 'Moradia', amount: 900 }), tx({ type: 'mercado', amount: 600 })],
      { moradia: 1000, alimentacao: 500, lazer: 0 },
    )
    expect(lines.map((l) => l.key)).toEqual(['alimentacao', 'moradia'])
    expect(lines[0].ratio).toBeCloseTo(1.2)
    expect(lines[1].spent).toBe(900)
  })
})
