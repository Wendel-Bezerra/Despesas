import { describe, expect, it } from 'vitest'
import { applyChanges, emptyData } from '../data/changes'
import { closeMonthChanges, monthlyYieldChanges, summarizeMonth } from './finance'
import { nextYield } from './investments'
import { getTotalValue, sumTotalValue } from './totals'
import type { AppData, Transaction } from '../types'

const NOW = new Date('2026-11-30T12:00:00Z')

const start = (): AppData => {
  const d = emptyData()
  return { ...d, settings: { ...d.settings, activeMonth: '2026-11', defaultSalary: 5000 } }
}

const aporte = (id: string, month: string, amount: number, rate?: number): Transaction => ({
  id,
  kind: 'investment',
  type: 'Renda Fixa',
  amount,
  rate,
  month,
  createdAt: `${month}-28T12:00:00Z`,
})

const add = (d: AppData, t: Transaction) => applyChanges(d, [{ op: 'putTransaction', value: t }])
const close = (d: AppData) => applyChanges(d, closeMonthChanges(d, NOW))
const value = (d: AppData, id: string) => getTotalValue(d.transactions.find((t) => t.id === id)!)

describe('rendimento automático na virada do mês', () => {
  it('só rende na virada, e o rendimento é reinvestido junto com o novo aporte', () => {
    // Mês 1: coloca 1000 a 1% — ainda não rendeu nada.
    let d = add(start(), aporte('a', '2026-11', 1000, 1))
    expect(value(d, 'a')).toBe(1000)

    // Virada para o mês 2: entra 1% sobre 1000.
    d = close(d)
    expect(value(d, 'a')).toBe(1010)
    const entry = d.transactions[0].yields![0]
    expect(entry).toMatchObject({ amount: 10, month: '2026-12', fromMonth: '2026-11', auto: true, rate: 1 })

    // Mês 2: mais 1000. Na virada, 1% sobre 1010 e 1% sobre 1000.
    d = add(d, aporte('b', '2026-12', 1000, 1))
    d = close(d)
    expect(value(d, 'a')).toBeCloseTo(1020.1)
    expect(value(d, 'b')).toBe(1010)
    expect(sumTotalValue(d.transactions)).toBeCloseTo(2030.1)
  })

  it('o rendimento não entra no salário nem como aporte do mês', () => {
    let d = add(start(), aporte('a', '2026-11', 1000, 1))
    d = close(d)
    const dez = summarizeMonth(d, '2026-12')
    expect(dez.investedThisMonth).toBe(0)
    expect(dez.balance).toBe(5000)
    expect(dez.investedToDate).toBe(1010)
  })

  it('não paga duas vezes o mesmo mês', () => {
    const d = add(start(), aporte('a', '2026-11', 1000, 1))
    const once = applyChanges(d, monthlyYieldChanges(d, '2026-11', NOW))
    expect(monthlyYieldChanges(once, '2026-11', NOW)).toEqual([])
  })

  it('ignora investimento sem taxa, aplicado depois do mês ou já todo resgatado', () => {
    let d = start()
    d = add(d, aporte('semTaxa', '2026-11', 1000))
    d = add(d, aporte('futuro', '2026-12', 1000, 1))
    d = add(d, {
      ...aporte('resgatado', '2026-10', 500, 1),
      withdrawals: [{ id: 'w', amount: 500, createdAt: NOW.toISOString(), month: '2026-11' }],
    })
    expect(monthlyYieldChanges(d, '2026-11', NOW)).toEqual([])
  })

  it('resgate parcial reduz a base do rendimento; arredonda em centavos', () => {
    const t = {
      ...aporte('a', '2026-11', 1000, 0.85),
      withdrawals: [{ id: 'w', amount: 333.33, createdAt: NOW.toISOString(), month: '2026-11' }],
    }
    expect(nextYield(t)).toBe(5.67) // 666,67 × 0,85% = 5,666…
  })
})

describe('saldo investido por mês', () => {
  it('olhando o mês passado, o rendimento creditado depois ainda não aparece', () => {
    let d = add(start(), aporte('a', '2026-11', 1000, 1))
    d = close(d)
    expect(summarizeMonth(d, '2026-11').investedToDate).toBe(1000)
    expect(summarizeMonth(d, '2026-12').investedToDate).toBe(1010)
  })
})
