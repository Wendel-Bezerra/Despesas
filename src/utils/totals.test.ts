import { describe, expect, it } from 'vitest'
import { getTotalValue, sumAmount, sumTotalValue, sumYields } from './totals'
import type { Transaction } from '../types'

const inv: Transaction = {
  id: 'a',
  kind: 'investment',
  type: 'Renda Fixa',
  amount: 1000,
  createdAt: '2026-01-01T12:00:00Z',
  yields: [
    { id: 'y1', amount: 10, createdAt: '2026-02-01T12:00:00Z' },
    { id: 'y2', amount: 12.5, createdAt: '2026-03-01T12:00:00Z' },
  ],
}

describe('totals', () => {
  it('valor total = aplicado + rendimentos', () => {
    expect(getTotalValue(inv)).toBe(1022.5)
    expect(sumYields([inv])).toBe(22.5)
  })

  it('sumAmount conta só o principal, que é o que saiu do salário', () => {
    expect(sumAmount([inv, { ...inv, id: 'b', yields: undefined, amount: 50 }])).toBe(1050)
    expect(sumTotalValue([inv, { ...inv, id: 'b', yields: undefined, amount: 50 }])).toBe(1072.5)
  })
})
