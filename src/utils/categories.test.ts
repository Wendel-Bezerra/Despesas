import { describe, expect, it } from 'vitest'
import { categoryForType } from './categories'
import { categoryBreakdown } from './breakdown'
import type { Transaction } from '../types'

const exp = (type: string, amount: number): Transaction => ({
  id: `${type}-${amount}`,
  kind: 'expense',
  type,
  amount,
  createdAt: '2026-01-05T12:00:00Z',
})

describe('categorias', () => {
  it('ignora acento e caixa, e resolve apelidos antigos', () => {
    expect(categoryForType('ALIMENTAÇÃO').key).toBe('alimentacao')
    expect(categoryForType('ifood').key).toBe('alimentacao')
    expect(categoryForType('Gasolina').key).toBe('transporte')
    expect(categoryForType('qualquer coisa').key).toBe('outros')
  })

  it('agrega por categoria, maior primeiro, com percentuais', () => {
    const slices = categoryBreakdown([exp('Moradia', 300), exp('mercado', 100), exp('Alimentação', 600)])
    expect(slices.map((s) => s.key)).toEqual(['alimentacao', 'moradia'])
    expect(slices[0].amount).toBe(700)
    expect(slices[0].pct).toBe(70)
    expect(slices[0].barPct).toBe(100)
  })
})
