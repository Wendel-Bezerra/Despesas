import { describe, expect, it } from 'vitest'
import { guessPayment, paymentBreakdown, paymentLabel, paymentOf } from './payment'
import type { CreditCard, Transaction } from '../types'

const exp = (amount: number, extra: Partial<Transaction> = {}): Transaction => ({
  id: crypto.randomUUID(),
  kind: 'expense',
  type: 'Outros',
  amount,
  createdAt: '2026-12-01T12:00:00Z',
  ...extra,
})

const nubank: CreditCard = {
  id: 'nu',
  name: 'Nubank',
  color: '#7a6ff0',
  closingDay: 3,
  dueDay: 10,
  createdAt: '2026-01-01T00:00:00Z',
}

describe('forma de pagamento', () => {
  it('compra num cartão cadastrado é crédito, mesmo sem o campo', () => {
    expect(paymentOf({ cardId: 'nu' })).toBe('credito')
    expect(paymentOf({ method: 'pix' })).toBe('pix')
    expect(paymentOf({})).toBeUndefined()
  })

  it('o rótulo traz o nome do cartão', () => {
    expect(paymentLabel({ cardId: 'nu', method: 'credito' }, [nubank])).toBe('Crédito · Nubank')
    expect(paymentLabel({ method: 'credito' }, [nubank])).toBe('Crédito')
    expect(paymentLabel({ method: 'debito' })).toBe('Débito')
    expect(paymentLabel({})).toBe('')
  })

  it('soma por forma, na ordem fixa e com "Não informado" por último', () => {
    const slices = paymentBreakdown([
      exp(30),
      exp(100, { method: 'pix' }),
      exp(50, { method: 'pix' }),
      exp(220, { cardId: 'nu', method: 'credito' }),
    ])
    expect(slices.map((s) => [s.key, s.amount, s.count])).toEqual([
      ['pix', 150, 2],
      ['credito', 220, 1],
      ['none', 30, 1],
    ])
    expect(slices.reduce((s, x) => s + x.pct, 0)).toBeCloseTo(100)
  })

  it('reconhece Pix, boleto, saque e débito no extrato', () => {
    expect(guessPayment('PIX ENVIADO - Maria')).toBe('pix')
    expect(guessPayment('Transferência enviada pelo Pix')).toBe('pix')
    expect(guessPayment('PAGAMENTO DE BOLETO ENEL')).toBe('boleto')
    expect(guessPayment('SAQUE 24H')).toBe('dinheiro')
    expect(guessPayment('COMPRA CARTAO DEBITO PADARIA')).toBe('debito')
    expect(guessPayment('Mercado Livre')).toBeUndefined()
  })
})
