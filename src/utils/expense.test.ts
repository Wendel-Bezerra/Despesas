import { describe, expect, it } from 'vitest'
import { buildExpense } from './expense'
import { dateInputToISO, toDateInput } from './months'
import type { CreditCard } from '../types'

const card: CreditCard = {
  id: 'c1',
  name: 'PicPay',
  color: '#000',
  closingDay: 25,
  dueDay: 5,
  createdAt: '2026-01-01T12:00:00.000Z',
}

const base = { description: '  Uber ', amount: 25.5, category: 'transporte', method: 'pix' as const }

describe('buildExpense', () => {
  it('despesa simples: sem mês próprio (o mês aberto é carimbado ao salvar) e descrição sem espaços', () => {
    const t = buildExpense({ ...base, date: '2026-12-02' })
    expect(t).toMatchObject({ kind: 'expense', type: 'Transporte', description: 'Uber', amount: 25.5, method: 'pix' })
    expect(t.month).toBeUndefined()
    expect(t.cardId).toBeUndefined()
  })

  it('no cartão, antes do fechamento: entra na fatura que vence no mês seguinte', () => {
    const t = buildExpense({ ...base, method: 'credito', card, date: '2026-12-02' })
    expect(t).toMatchObject({ cardId: 'c1', month: '2027-01' })
  })

  it('no cartão, a partir do fechamento: vai para a fatura seguinte', () => {
    const t = buildExpense({ ...base, method: 'credito', card, date: '2026-12-25' })
    expect(t.month).toBe('2027-02')
  })
})

describe('datas de formulário', () => {
  it('ida e volta mantém o dia, mesmo no último dia do mês', () => {
    for (const d of ['2026-12-31', '2026-03-01', '2028-02-29']) {
      expect(toDateInput(new Date(dateInputToISO(d)))).toBe(d)
    }
  })
})
