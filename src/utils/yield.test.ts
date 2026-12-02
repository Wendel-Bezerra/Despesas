import { describe, expect, it } from 'vitest'
import { applyChanges, emptyData } from '../data/changes'
import { closeMonthChanges, monthlyYieldChanges, summarizeMonth } from './finance'
import { cdiMonthlyRate, effectiveRate, monthYield, nextYield } from './investments'
import { getTotalValue, sumTotalValue } from './totals'
import type { AppData, Transaction } from '../types'

const NOW = new Date('2026-11-30T12:00:00Z')

const start = (): AppData => {
  const d = emptyData()
  return { ...d, settings: { ...d.settings, activeMonth: '2026-11', defaultSalary: 5000 } }
}

/* Noon local time, like the form saves it. */
const at = (date: string) => new Date(`${date}T12:00:00`).toISOString()

const aporte = (id: string, date: string, amount: number, rate?: number): Transaction => ({
  id,
  kind: 'investment',
  type: 'Renda Fixa',
  amount,
  rate,
  month: date.slice(0, 7),
  createdAt: at(date),
})

const add = (d: AppData, t: Transaction) => applyChanges(d, [{ op: 'putTransaction', value: t }])
const close = (d: AppData) => applyChanges(d, closeMonthChanges(d, NOW))
const value = (d: AppData, id: string) => getTotalValue(d.transactions.find((t) => t.id === id)!)

describe('rendimento automático na virada do mês', () => {
  it('aplicado no dia 1, rende a taxa cheia; o rendimento é reinvestido com o novo aporte', () => {
    // Mês 1: coloca 1000 a 1% no dia 1 — ainda não rendeu nada.
    let d = add(start(), aporte('a', '2026-11-01', 1000, 1))
    expect(value(d, 'a')).toBe(1000)

    // Virada para o mês 2: entra 1% sobre 1000.
    d = close(d)
    expect(value(d, 'a')).toBe(1010)
    const entry = d.transactions[0].yields![0]
    expect(entry).toMatchObject({ amount: 10, month: '2026-12', fromMonth: '2026-11', auto: true, rate: 1 })
    expect(entry.days).toBeUndefined()

    // Mês 2: mais 1000 no dia 1. Na virada, 1% sobre 1010 e 1% sobre 1000.
    d = add(d, aporte('b', '2026-12-01', 1000, 1))
    d = close(d)
    expect(value(d, 'a')).toBeCloseTo(1020.1)
    expect(value(d, 'b')).toBe(1010)
    expect(sumTotalValue(d.transactions)).toBeCloseTo(2030.1)
  })

  it('aplicado no meio do mês, rende só os dias em que ficou aplicado', () => {
    // 16/11: 15 dos 30 dias → (1,01^(15/30) − 1) × 1000 = 4,99
    const t = aporte('a', '2026-11-16', 1000, 1)
    expect(monthYield(t, '2026-11')).toEqual({ amount: 4.99, days: 15, monthDays: 30 })
    // Último dia: 1 de 30
    expect(nextYield(aporte('b', '2026-11-30', 1000, 1), '2026-11')).toBe(0.33)
    // No mês seguinte já rende o mês cheio
    expect(nextYield(t, '2026-12')).toBe(10)
  })

  it('a virada registra quantos dias renderam', () => {
    let d = add(start(), aporte('a', '2026-11-16', 1000, 1))
    d = close(d)
    expect(d.transactions[0].yields![0]).toMatchObject({ amount: 4.99, days: 15, monthDays: 30 })
  })

  it('o rendimento não entra no salário nem como aporte do mês', () => {
    let d = add(start(), aporte('a', '2026-11-01', 1000, 1))
    d = close(d)
    const dez = summarizeMonth(d, '2026-12')
    expect(dez.investedThisMonth).toBe(0)
    expect(dez.balance).toBe(5000)
    expect(dez.investedToDate).toBe(1010)
  })

  it('não paga duas vezes o mesmo mês', () => {
    const d = add(start(), aporte('a', '2026-11-01', 1000, 1))
    const once = applyChanges(d, monthlyYieldChanges(d, '2026-11', NOW))
    expect(monthlyYieldChanges(once, '2026-11', NOW)).toEqual([])
  })

  it('ignora investimento sem taxa, aplicado depois do mês ou já todo resgatado no dia 1', () => {
    let d = start()
    d = add(d, aporte('semTaxa', '2026-11-01', 1000))
    d = add(d, aporte('futuro', '2026-12-01', 1000, 1))
    d = add(d, {
      ...aporte('resgatado', '2026-10-01', 500, 1),
      withdrawals: [{ id: 'w', amount: 500, createdAt: at('2026-11-01'), month: '2026-11' }],
    })
    expect(monthlyYieldChanges(d, '2026-11', NOW)).toEqual([])
  })

  it('o que foi resgatado no meio do mês rende até o dia do resgate', () => {
    // 1000 desde outubro; 400 saem no dia 16/11 (ficaram 15 dias).
    const t = {
      ...aporte('a', '2026-10-01', 1000, 1),
      withdrawals: [{ id: 'w', amount: 400, createdAt: at('2026-11-16'), month: '2026-11' }],
    }
    // 600 × 1% + 400 × (1,01^(15/30) − 1) = 6 + 1,995… = 8,00
    expect(nextYield(t, '2026-11')).toBe(8)
  })
})

describe('saldo investido por mês', () => {
  it('olhando o mês passado, o rendimento creditado depois ainda não aparece', () => {
    let d = add(start(), aporte('a', '2026-11-01', 1000, 1))
    d = close(d)
    expect(summarizeMonth(d, '2026-11').investedToDate).toBe(1000)
    expect(summarizeMonth(d, '2026-12').investedToDate).toBe(1010)
  })
})

describe('rendimento em % do CDI', () => {
  const cdb = (id: string, date: string, amount: number, cdiPercent: number): Transaction => ({
    ...aporte(id, date, amount),
    cdiPercent,
  })
  const withCdi = (cdiAnnual?: number): AppData => {
    const d = start()
    return { ...d, settings: { ...d.settings, cdiAnnual } }
  }

  it('CDI de 12% ao ano a 100% vira 0,9489% ao mês', () => {
    expect(cdiMonthlyRate(12)).toBeCloseTo(0.9489, 4)
    expect(effectiveRate({ cdiPercent: 100 }, 12)).toBeCloseTo(0.9489, 4)
    expect(nextYield(cdb('a', '2026-11-01', 1000, 100), '2026-11', 12)).toBe(9.49)
  })

  it('110% do CDI rende 10% a mais', () => {
    expect(nextYield(cdb('a', '2026-11-01', 1000, 110), '2026-11', 12)).toBe(10.44)
  })

  it('o proporcional aos dias continua valendo', () => {
    // 16/11: 15 de 30 dias → (1,009489^(15/30) − 1) × 1000 = 4,73
    expect(monthYield(cdb('a', '2026-11-16', 1000, 100), '2026-11', 12)).toEqual({
      amount: 4.73,
      days: 15,
      monthDays: 30,
    })
  })

  it('sem CDI informado não rende', () => {
    const t = cdb('a', '2026-11-01', 1000, 100)
    expect(nextYield(t, '2026-11')).toBe(0)
    expect(nextYield(t, '2026-11', 0)).toBe(0)
    expect(monthlyYieldChanges(add(withCdi(), t), '2026-11', NOW)).toEqual([])
  })

  it('o % do CDI vale no lugar da taxa fixa', () => {
    const t = { ...cdb('a', '2026-11-01', 1000, 100), rate: 5 }
    expect(nextYield(t, '2026-11', 12)).toBe(9.49)
  })

  it('taxa fixa não depende do CDI', () => {
    const t = aporte('a', '2026-11-01', 1000, 1)
    expect(nextYield(t, '2026-11', 12)).toBe(10)
    expect(nextYield(t, '2026-11')).toBe(10)
  })

  it('a virada guarda a taxa efetiva usada e o % do CDI', () => {
    let d = add(withCdi(12), cdb('a', '2026-11-01', 1000, 110))
    d = close(d)
    expect(d.transactions[0].yields![0]).toMatchObject({
      amount: 10.44,
      auto: true,
      fromMonth: '2026-11',
      rate: 1.0438,
      cdiPercent: 110,
    })
    // Taxa fixa segue sem cdiPercent no histórico.
    let f = add(withCdi(12), aporte('b', '2026-11-01', 1000, 1))
    f = close(f)
    expect(f.transactions[0].yields![0].cdiPercent).toBeUndefined()
  })
})
