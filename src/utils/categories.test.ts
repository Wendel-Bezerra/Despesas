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

describe('categorias personalizadas', () => {
  it('reconhece a categoria criada pelo nome ou pela chave, e some ao remover', async () => {
    const { registerCategories, activeCategories, allCategories, softOf } = await import('./categories')
    registerCategories([{ key: 'pets', label: 'Pets', color: '#e46b9a', icon: '♥' }], ['educacao'])
    expect(categoryForType('Pets').key).toBe('pets')
    expect(categoryForType('PETS').color).toBe('#e46b9a')
    expect(activeCategories().map((c) => c.key)).not.toContain('educacao')
    expect(allCategories().map((c) => c.key)).toContain('educacao')
    expect(activeCategories().slice(-1)[0].key).toBe('outros')
    expect(categoryBreakdown([exp('Pets', 50)])[0].key).toBe('pets')
    expect(softOf('#000000')).toContain('color-mix')
    registerCategories()
    expect(categoryForType('Pets').key).toBe('outros')
  })
})
