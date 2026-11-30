import { describe, expect, it } from 'vitest'
import { getTransactionMonth, monthWindow, nextMonthKey, prevMonthKey, shiftMonthKey } from './months'

describe('months', () => {
  it('vira o ano nos dois sentidos', () => {
    expect(nextMonthKey('2026-12')).toBe('2027-01')
    expect(prevMonthKey('2026-01')).toBe('2025-12')
    expect(shiftMonthKey('2026-03', -14)).toBe('2025-01')
  })

  it('monta a janela do mais antigo para o mais novo', () => {
    expect(monthWindow('2026-02', 3)).toEqual(['2025-12', '2026-01', '2026-02'])
  })

  it('usa o campo month e cai para createdAt em registros antigos', () => {
    expect(getTransactionMonth({ month: '2026-05', createdAt: '2026-06-10T12:00:00Z' })).toBe('2026-05')
    expect(getTransactionMonth({ createdAt: '2026-06-10T12:00:00Z' })).toBe('2026-06')
  })
})
