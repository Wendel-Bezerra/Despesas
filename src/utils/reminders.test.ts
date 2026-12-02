import { describe, expect, it } from 'vitest'
import { emptyData } from '../data/changes'
import { buildReminder, dueBills, reminderLines } from './reminders'
import type { AppData, Transaction } from '../types'

const TODAY = '2026-11-15'

const tx = (over: Partial<Transaction>): Transaction => ({
  id: Math.random().toString(36).slice(2),
  kind: 'expense',
  type: 'Moradia',
  amount: 100,
  createdAt: '2026-11-01T12:00:00Z',
  month: '2026-11',
  ...over,
})

const data = (transactions: Transaction[]): AppData => {
  const d = emptyData()
  return { ...d, transactions, settings: { ...d.settings, activeMonth: '2026-11' } }
}

/* Intl puts a non-breaking space after "R$" */
const plain = (s: string) => s.replace(/ /g, ' ')

describe('contas que entram no lembrete', () => {
  it('pega atrasadas, de hoje e de amanhã, da mais urgente para a menos', () => {
    const bills = dueBills(
      data([
        tx({ id: 'amanha', dueDate: '2026-11-16' }),
        tx({ id: 'depois', dueDate: '2026-11-17' }),
        tx({ id: 'hoje', dueDate: '2026-11-15' }),
        tx({ id: 'atrasada', dueDate: '2026-11-10' }),
      ]),
      TODAY,
    )
    expect(bills.map((b) => [b.tx.id, b.urgency])).toEqual([
      ['atrasada', 'overdue'],
      ['hoje', 'today'],
      ['amanha', 'tomorrow'],
    ])
  })

  it('ignora contas pagas, despesas sem vencimento e investimentos', () => {
    const bills = dueBills(
      data([
        tx({ dueDate: '2026-11-15', paid: true }),
        tx({}),
        tx({ kind: 'investment', dueDate: '2026-11-15' }),
      ]),
      TODAY,
    )
    expect(bills).toEqual([])
  })

  it('só olha o mês aberto', () => {
    const bills = dueBills(
      data([
        tx({ id: 'velha', month: '2026-10', dueDate: '2026-10-10' }),
        tx({ id: 'futura', month: '2026-12', dueDate: '2026-11-15' }),
        tx({ id: 'aberta', dueDate: '2026-11-15' }),
      ]),
      TODAY,
    )
    expect(bills.map((b) => b.tx.id)).toEqual(['aberta'])
  })

  it('amanhã atravessa a virada do mês do calendário', () => {
    const bills = dueBills(data([tx({ id: 'dia1', dueDate: '2026-12-01' })]), '2026-11-30')
    expect(bills.map((b) => b.urgency)).toEqual(['tomorrow'])
  })
})

describe('texto do aviso', () => {
  it('sem nada a vencer não há aviso', () => {
    expect(buildReminder(data([tx({ dueDate: '2026-11-25' })]), TODAY)).toBeNull()
  })

  it('um só grupo: a contagem vai no título e as contas no corpo', () => {
    const r = buildReminder(
      data([
        tx({ description: 'Aluguel', amount: 1200, dueDate: '2026-11-15' }),
        tx({ description: 'Internet', amount: 99.9, dueDate: '2026-11-15' }),
      ]),
      TODAY,
    )
    expect(r?.title).toBe('2 contas vencem hoje')
    expect(plain(r?.body ?? '')).toBe('Aluguel (R$ 1.200,00), Internet (R$ 99,90)')
  })

  it('singular e plural', () => {
    const one = (dueDate: string) => buildReminder(data([tx({ dueDate })]), TODAY)?.title
    expect(one('2026-11-15')).toBe('1 conta vence hoje')
    expect(one('2026-11-16')).toBe('1 conta vence amanhã')
    expect(one('2026-11-01')).toBe('1 conta atrasada')
    const two = buildReminder(data([tx({ dueDate: '2026-11-01' }), tx({ dueDate: '2026-11-02' })]), TODAY)
    expect(two?.title).toBe('2 contas atrasadas')
  })

  it('grupos misturados: uma linha por grupo', () => {
    const r = buildReminder(
      data([
        tx({ description: 'Luz', amount: 180, dueDate: '2026-11-10' }),
        tx({ description: 'Aluguel', amount: 1200, dueDate: '2026-11-15' }),
        tx({ description: 'Internet', amount: 99.9, dueDate: '2026-11-15' }),
        tx({ description: 'Academia', amount: 89, dueDate: '2026-11-16' }),
      ]),
      TODAY,
    )
    expect(r?.title).toBe('4 contas pedem atenção')
    expect(plain(r?.body ?? '').split('\n')).toEqual([
      '1 conta atrasada: Luz (R$ 180,00)',
      '2 contas vencem hoje: Aluguel (R$ 1.200,00), Internet (R$ 99,90)',
      '1 conta vence amanhã: Academia (R$ 89,00)',
    ])
  })

  it('sem descrição usa a categoria; lista longa é resumida', () => {
    const bills = dueBills(
      data(Array.from({ length: 6 }, (_, i) => tx({ id: `c${i}`, type: 'Saúde', dueDate: '2026-11-15' }))),
      TODAY,
    )
    const [line] = reminderLines(bills)
    expect(plain(line)).toBe(
      '6 contas vencem hoje: Saúde (R$ 100,00), Saúde (R$ 100,00), Saúde (R$ 100,00), Saúde (R$ 100,00) e mais 2',
    )
  })
})
