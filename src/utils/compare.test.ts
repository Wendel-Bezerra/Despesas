import { describe, expect, it } from 'vitest'
import { emptyData } from '../data/changes'
import { budgetLines } from './finance'
import { budgetAlerts, compareMonths, delta } from './compare'
import type { AppData, Transaction } from '../types'

const base = (transactions: Transaction[]): AppData => {
  const d = emptyData()
  return { ...d, transactions, settings: { ...d.settings, activeMonth: '2026-11', defaultSalary: 5000 } }
}

let n = 0
const tx = (over: Partial<Transaction>): Transaction => ({
  id: `t${n++}`,
  kind: 'expense',
  type: 'Moradia',
  amount: 100,
  createdAt: '2026-11-10T12:00:00Z',
  month: '2026-11',
  ...over,
})

describe('delta', () => {
  it('sobe e desce com diferença e percentual', () => {
    expect(delta(150, 100)).toMatchObject({ diff: 50, pct: 50, status: 'up' })
    expect(delta(75, 100)).toMatchObject({ diff: -25, pct: -25, status: 'down' })
  })

  it('novo no mês: sem percentual, nunca Infinity', () => {
    expect(delta(80, 0)).toMatchObject({ diff: 80, pct: null, status: 'new' })
  })

  it('nada neste mês: -100%', () => {
    expect(delta(0, 80)).toMatchObject({ diff: -80, pct: -100, status: 'gone' })
  })

  it('zero dos dois lados não vira NaN', () => {
    expect(delta(0, 0)).toMatchObject({ diff: 0, pct: null, status: 'same' })
  })

  it('ruído de ponto flutuante não conta como mudança', () => {
    expect(delta(0.1 + 0.2, 0.3)).toMatchObject({ diff: 0, status: 'same' })
  })
})

describe('compareMonths', () => {
  const data = base([
    tx({ type: 'Moradia', amount: 1500, month: '2026-10' }),
    tx({ type: 'Moradia', amount: 1500 }),
    tx({ type: 'Alimentação', amount: 400, month: '2026-10' }),
    tx({ type: 'Alimentação', amount: 650 }),
    tx({ type: 'Lazer', amount: 200, month: '2026-10' }),
    tx({ type: 'Saúde', amount: 90 }),
    tx({ type: 'Transporte', amount: 300, month: '2026-10' }),
    tx({ type: 'Transporte', amount: 240 }),
    /* Not an expense — must not leak into the comparison. */
    tx({ kind: 'investment', type: 'CDB', amount: 1000 }),
  ])
  const c = compareMonths(data, '2026-11')

  it('compara com o mês anterior e soma o total', () => {
    expect(c.previousMonth).toBe('2026-10')
    expect(c.hasPrevious).toBe(true)
    expect(c.total).toMatchObject({ current: 2480, previous: 2400, diff: 80, status: 'up' })
    expect(c.total.pct).toBeCloseTo(3.33, 1)
  })

  it('ordena pela maior mudança e deixa de fora o que não mudou', () => {
    expect(c.categories.map((x) => x.key)).toEqual(['alimentacao', 'lazer', 'saude', 'transporte'])
    expect(c.categories.find((x) => x.key === 'moradia')).toBeUndefined()
  })

  it('marca categoria nova, sumida, em alta e em queda', () => {
    const by = Object.fromEntries(c.categories.map((x) => [x.key, x]))
    expect(by.alimentacao).toMatchObject({ status: 'up', diff: 250, pct: 62.5 })
    expect(by.lazer).toMatchObject({ status: 'gone', diff: -200, pct: -100 })
    expect(by.saude).toMatchObject({ status: 'new', diff: 90, pct: null })
    expect(by.transporte).toMatchObject({ status: 'down', diff: -60, pct: -20 })
  })

  it('nenhum número é NaN ou infinito', () => {
    for (const x of [...c.categories, c.total]) {
      for (const v of [x.current, x.previous, x.diff, x.pct ?? 0]) expect(Number.isFinite(v)).toBe(true)
    }
  })

  it('sem gastos no mês anterior não há comparação', () => {
    const only = compareMonths(base([tx({ amount: 300 })]), '2026-11')
    expect(only.hasPrevious).toBe(false)
    expect(only.total).toMatchObject({ pct: null, status: 'new' })
  })

  it('vira o ano: janeiro compara com dezembro', () => {
    const d = base([tx({ month: '2025-12', amount: 50 }), tx({ month: '2026-01', amount: 100 })])
    const j = compareMonths(d, '2026-01')
    expect(j.previousMonth).toBe('2025-12')
    expect(j.total).toMatchObject({ diff: 50, pct: 100 })
  })

  it('compra no cartão conta no mês da fatura, não no da compra', () => {
    /* Bought in October, fatura due in November: `month` carries the fatura month. */
    const d = base([
      tx({ type: 'Lazer', amount: 120, month: '2026-11', createdAt: '2026-10-28T12:00:00Z', cardId: 'c1' }),
      tx({ type: 'Lazer', amount: 100, month: '2026-10', createdAt: '2026-10-05T12:00:00Z' }),
    ])
    expect(compareMonths(d, '2026-11').categories[0]).toMatchObject({ key: 'lazer', current: 120, previous: 100 })
  })
})

describe('budgetAlerts', () => {
  const lines = budgetLines(
    [
      tx({ type: 'Moradia', amount: 500 }),
      tx({ type: 'Alimentação', amount: 800 }),
      tx({ type: 'Lazer', amount: 350 }),
      tx({ type: 'Transporte', amount: 200 }),
    ],
    { moradia: 2000, alimentacao: 1000, lazer: 300, transporte: 200, saude: 0 },
  )
  const alerts = budgetAlerts(lines)
  const by = Object.fromEntries(alerts.map((a) => [a.key, a]))

  it('80% avisa, 100% estoura', () => {
    expect(by.moradia.level).toBe('ok')
    expect(by.alimentacao.level).toBe('warn')
    expect(by.transporte.level).toBe('over')
    expect(by.lazer.level).toBe('over')
  })

  it('calcula quanto resta ou quanto passou', () => {
    expect(by.alimentacao).toMatchObject({ remaining: 200, exceeded: 0 })
    expect(by.lazer).toMatchObject({ remaining: 0, exceeded: 50 })
    expect(by.transporte).toMatchObject({ remaining: 0, exceeded: 0 })
  })

  it('os piores vêm primeiro', () => {
    expect(alerts.map((a) => a.key)).toEqual(['lazer', 'transporte', 'alimentacao', 'moradia'])
  })

  it('categoria sem limite fica de fora', () => {
    expect(by.saude).toBeUndefined()
  })
})
