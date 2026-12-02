import { describe, expect, it } from 'vitest'
import { monthsToReach, patrimonyHistory, simulate } from './projection'
import { valueAt } from './totals'
import type { Transaction } from '../types'

const inv = (over: Partial<Transaction>): Transaction => ({
  id: 'a',
  kind: 'investment',
  type: 'Renda Fixa',
  amount: 1000,
  createdAt: '2026-01-10T12:00:00Z',
  month: '2026-01',
  ...over,
})

describe('patrimonyHistory', () => {
  it('vazio sem investimentos ou quando o primeiro é depois do fim', () => {
    expect(patrimonyHistory([], '2026-03')).toEqual([])
    expect(patrimonyHistory([inv({ month: '2026-05' })], '2026-03')).toEqual([])
  })

  it('ignora despesas', () => {
    expect(patrimonyHistory([inv({ kind: 'expense' })], '2026-03')).toEqual([])
  })

  it('um ponto por mês, do primeiro aporte até o mês final, atravessando o ano', () => {
    const h = patrimonyHistory([inv({ month: '2025-11' })], '2026-02')
    expect(h.map((p) => p.month)).toEqual(['2025-11', '2025-12', '2026-01', '2026-02'])
  })

  it('rendimento entra no mês que ele carrega', () => {
    const t = inv({
      yields: [
        { id: 'y1', amount: 10, createdAt: '2026-02-01T12:00:00Z', month: '2026-02' },
        { id: 'y2', amount: 10.1, createdAt: '2026-03-01T12:00:00Z', month: '2026-03' },
      ],
    })
    expect(patrimonyHistory([t], '2026-03')).toEqual([
      { month: '2026-01', contributed: 1000, yields: 0, total: 1000 },
      { month: '2026-02', contributed: 1000, yields: 10, total: 1010 },
      { month: '2026-03', contributed: 1000, yields: 20.1, total: 1020.1 },
    ])
  })

  it('rendimento antigo sem mês conta desde o início', () => {
    const t = inv({ yields: [{ id: 'y', amount: 5, createdAt: '2026-02-01T12:00:00Z' }] })
    expect(patrimonyHistory([t], '2026-01')[0]).toMatchObject({ contributed: 1000, yields: 5 })
  })

  it('resgate sai do aportado a partir do mês dele', () => {
    const t = inv({
      withdrawals: [{ id: 'w', amount: 300, createdAt: '2026-02-05T12:00:00Z', month: '2026-02' }],
    })
    const h = patrimonyHistory([t], '2026-02')
    expect(h[0]).toMatchObject({ contributed: 1000, total: 1000 })
    expect(h[1]).toMatchObject({ contributed: 700, yields: 0, total: 700 })
  })

  it('resgate maior que o aplicado consome o rendimento, sem aportado negativo', () => {
    const t = inv({
      yields: [{ id: 'y', amount: 100, createdAt: '2026-02-01T12:00:00Z', month: '2026-02' }],
      withdrawals: [{ id: 'w', amount: 1050, createdAt: '2026-02-05T12:00:00Z', month: '2026-02' }],
    })
    expect(patrimonyHistory([t], '2026-02')[1]).toEqual({
      month: '2026-02',
      contributed: 0,
      yields: 50,
      total: 50,
    })
  })

  it('soma vários investimentos e bate com valueAt', () => {
    const a = inv({
      yields: [{ id: 'y', amount: 10, createdAt: '2026-02-01T12:00:00Z', month: '2026-02' }],
    })
    const b = inv({ id: 'b', amount: 500, month: '2026-02', createdAt: '2026-02-03T12:00:00Z' })
    const h = patrimonyHistory([a, b], '2026-03')
    expect(h.map((p) => p.total)).toEqual([1000, 1510, 1510])
    for (const p of h) {
      const expected = [a, b]
        .filter((t) => t.month! <= p.month)
        .reduce((s, t) => s + valueAt(t, p.month), 0)
      expect(p.total).toBeCloseTo(expected, 2)
    }
  })
})

describe('simulate', () => {
  it('1000 a 1% por 1 mês = 1010', () => {
    const p = simulate({ initial: 1000, monthly: 0, rate: 1, months: 1 })
    expect(p).toHaveLength(2)
    expect(p[0]).toEqual({ month: 0, value: 1000, contributed: 1000, interest: 0 })
    expect(p[1]).toEqual({ month: 1, value: 1010, contributed: 1000, interest: 10 })
  })

  it('1000 + 1000/mês a 1%: mês 1 = 1010, mês 2 = 2030,10', () => {
    const p = simulate({ initial: 1000, monthly: 1000, rate: 1, months: 2 })
    expect(p[1].value).toBe(1010)
    expect(p[2].value).toBe(2030.1)
    expect(p[2].contributed).toBe(2000)
    expect(p[2].interest).toBe(30.1)
  })

  it('juros compostos sem aporte', () => {
    const p = simulate({ initial: 1000, monthly: 0, rate: 1, months: 12 })
    expect(p[12].value).toBeCloseTo(1000 * Math.pow(1.01, 12), 1)
  })

  it('taxa zero só soma os aportes', () => {
    const p = simulate({ initial: 100, monthly: 50, rate: 0, months: 3 })
    expect(p[3]).toEqual({ month: 3, value: 200, contributed: 200, interest: 0 })
  })

  it('entradas inválidas viram zero e os meses têm teto', () => {
    expect(simulate({ initial: NaN, monthly: -5, rate: NaN, months: NaN })).toEqual([
      { month: 0, value: 0, contributed: 0, interest: 0 },
    ])
    expect(simulate({ initial: 1, monthly: 0, rate: 0, months: 99999 })).toHaveLength(601)
  })
})

describe('monthsToReach', () => {
  it('0 quando já chegou ou não há alvo', () => {
    expect(monthsToReach(1000, 1000, 100, 1)).toBe(0)
    expect(monthsToReach(0, 0, 100, 1)).toBe(0)
  })

  it('bate com a simulação', () => {
    expect(monthsToReach(1010, 1000, 1000, 1)).toBe(1)
    expect(monthsToReach(2030.1, 1000, 1000, 1)).toBe(2)
    expect(monthsToReach(2030.11, 1000, 1000, 1)).toBe(3)
  })

  it('só com aportes, sem taxa', () => {
    /* The first aporte is what is already saved, so 0 → 500 takes 1 idle month + 5 aportes */
    expect(monthsToReach(500, 0, 100, 0)).toBe(6)
  })

  it('null quando não chega', () => {
    expect(monthsToReach(1000, 500, 0, 0)).toBeNull()
    expect(monthsToReach(1000, 0, 0, 1)).toBeNull()
    expect(monthsToReach(1e12, 100, 1, 0.1)).toBeNull()
  })
})
