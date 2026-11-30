import { describe, expect, it } from 'vitest'
import { formatMoneyInput, parseMoney } from './money'

describe('parseMoney', () => {
  it.each([
    ['45,90', 45.9],
    ['1.234,56', 1234.56],
    ['1234,5', 1234.5],
    ['45.90', 45.9],
    ['1.234.567', 1234567],
    ['R$ 2.500,00', 2500],
    ['10', 10],
  ])('%s → %d', (raw, expected) => {
    expect(parseMoney(raw)).toBe(expected)
  })

  it('rejeita o que não é número', () => {
    expect(parseMoney('')).toBeNaN()
    expect(parseMoney('abc')).toBeNaN()
    expect(parseMoney('1,2,3')).toBeNaN()
  })

  it('arredonda para centavos', () => {
    expect(parseMoney('0,005')).toBe(0.01)
  })
})

describe('formatMoneyInput', () => {
  it('formata em pt-BR com 2 casas, e volta pelo parse', () => {
    expect(formatMoneyInput(1234.5)).toBe('1.234,50')
    expect(parseMoney(formatMoneyInput(98765.43))).toBe(98765.43)
  })
})
