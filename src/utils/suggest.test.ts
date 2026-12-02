import { describe, expect, it } from 'vitest'
import { lastUsed, suggestDescriptions } from './suggest'
import type { Transaction } from '../types'

let n = 0
const tx = (description: string, day: string, extra: Partial<Transaction> = {}): Transaction => ({
  id: `t${n++}`,
  kind: 'expense',
  type: 'Alimentação',
  amount: 10,
  createdAt: `${day}T12:00:00.000Z`,
  description,
  ...extra,
})

describe('suggestDescriptions', () => {
  it('returns nothing for an empty or blank query', () => {
    const list = [tx('Mercado', '2026-01-10')]
    expect(suggestDescriptions(list, '')).toEqual([])
    expect(suggestDescriptions(list, '   ')).toEqual([])
  })

  it('ignores accents and case, in both directions', () => {
    const list = [tx('Farmácia São João', '2026-01-10'), tx('Padaria', '2026-01-11')]
    expect(suggestDescriptions(list, 'farmacia')).toEqual(['Farmácia São João'])
    expect(suggestDescriptions(list, 'SÃO')).toEqual(['Farmácia São João'])
  })

  it('deduplicates, keeping the most recent spelling', () => {
    const list = [tx('uber', '2026-01-01'), tx('Uber', '2026-02-01'), tx('UBER ', '2026-01-15')]
    expect(suggestDescriptions(list, 'ub')).toEqual(['Uber'])
  })

  it('puts frequent and recent descriptions first', () => {
    const list = [
      tx('Mercado Extra', '2026-03-01'),
      tx('Mercado Dia', '2026-03-02'),
      tx('Mercado Dia', '2026-03-03'),
      tx('Mercado Dia', '2026-03-04'),
      tx('Mercado Velho', '2024-01-01'),
      tx('Mercado Velho', '2024-01-02'),
    ]
    expect(suggestDescriptions(list, 'merc')).toEqual(['Mercado Dia', 'Mercado Extra', 'Mercado Velho'])
  })

  it('prefers matches at the start of a word', () => {
    const list = [
      tx('Supermercado', '2026-03-05'),
      tx('Supermercado', '2026-03-06'),
      tx('Feira e mercado', '2026-03-01'),
      tx('Mercado', '2026-01-01'),
    ]
    expect(suggestDescriptions(list, 'merc')).toEqual(['Feira e mercado', 'Mercado', 'Supermercado'])
  })

  it('caps the list at 5 by default', () => {
    const list = Array.from({ length: 8 }, (_, i) => tx(`Loja ${i}`, `2026-01-0${i + 1}`))
    expect(suggestDescriptions(list, 'loja')).toHaveLength(5)
    expect(suggestDescriptions(list, 'loja', 2)).toEqual(['Loja 7', 'Loja 6'])
  })

  it('skips investments and records without description', () => {
    const list = [
      tx('Mercado futuro', '2026-01-01', { kind: 'investment' }),
      tx('', '2026-01-02'),
      { ...tx('x', '2026-01-03'), description: undefined },
    ]
    expect(suggestDescriptions(list, 'm')).toEqual([])
  })
})

describe('lastUsed', () => {
  it('returns the category, method and card of the most recent exact match', () => {
    const list = [
      tx('Uber', '2026-01-01', { type: 'Lazer', method: 'pix' }),
      tx('uber', '2026-02-01', { type: 'Transporte', method: 'credito', cardId: 'c1' }),
      tx('Uber Eats', '2026-03-01', { type: 'Alimentação', method: 'debito' }),
    ]
    expect(lastUsed(list, ' UBER ')).toEqual({ type: 'Transporte', method: 'credito', cardId: 'c1' })
  })

  it('does not depend on the order of the list', () => {
    const list = [
      tx('Luz', '2026-05-01', { type: 'Moradia', method: 'boleto' }),
      tx('Luz', '2026-01-01', { type: 'Outros', method: 'pix' }),
    ]
    expect(lastUsed(list, 'luz')).toEqual({ type: 'Moradia', method: 'boleto', cardId: undefined })
  })

  it('treats a card purchase without method as credit, and old records as unknown', () => {
    expect(lastUsed([tx('Loja', '2026-01-01', { cardId: 'c9' })], 'loja')?.method).toBe('credito')
    expect(lastUsed([tx('Loja', '2026-01-01')], 'loja')).toEqual({
      type: 'Alimentação',
      method: undefined,
      cardId: undefined,
    })
  })

  it('needs the whole description, not a part of it', () => {
    const list = [tx('Mercado Dia', '2026-01-01')]
    expect(lastUsed(list, 'Mercado')).toBeUndefined()
    expect(lastUsed(list, '')).toBeUndefined()
    expect(lastUsed([tx('Mercado', '2026-01-01', { kind: 'investment' })], 'Mercado')).toBeUndefined()
  })
})
