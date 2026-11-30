import { describe, expect, it } from 'vitest'
import { emptyData } from '../data/changes'
import {
  averageMonthlyExpenses,
  billsFor,
  buildInstallments,
  commitmentsAhead,
  dateInMonth,
  goalProgress,
  launchRecurring,
  summarizeMonth,
} from './finance'
import { getTotalValue } from './totals'
import type { AppData, Goal, RecurringExpense, Transaction } from '../types'

const base = (over: Partial<AppData> = {}): AppData => {
  const d = emptyData()
  return { ...d, ...over, settings: { ...d.settings, activeMonth: '2026-11', defaultSalary: 5000, ...over.settings } }
}

const tx = (over: Partial<Transaction>): Transaction => ({
  id: Math.random().toString(36).slice(2),
  kind: 'expense',
  type: 'Moradia',
  amount: 100,
  createdAt: '2026-11-10T12:00:00Z',
  month: '2026-11',
  ...over,
})

describe('compras parceladas', () => {
  it('divide o total em parcelas mensais que somam exatamente o total', () => {
    const p = buildInstallments({ kind: 'expense', type: 'Lazer', description: 'TV' }, 1000, 3, '2026-11', 31, 'g')
    expect(p.map((x) => x.month)).toEqual(['2026-11', '2026-12', '2027-01'])
    expect(p.map((x) => x.amount)).toEqual([333.34, 333.33, 333.33])
    expect(p.reduce((s, x) => s + Math.round(x.amount * 100), 0)).toBe(100000)
    expect(p[1].installment).toEqual({ group: 'g', index: 2, count: 3 })
    expect(new Set(p.map((x) => x.id)).size).toBe(3)
  })

  it('só a parcela do mês entra no saldo do mês', () => {
    const p = buildInstallments({ kind: 'expense', type: 'Lazer' }, 600, 3, '2026-11', 5, 'g')
    const s = summarizeMonth(base({ transactions: p }), '2026-11')
    expect(s.totalExpenses).toBe(200)
  })

  it('dia 31 vira o último dia em meses curtos', () => {
    expect(dateInMonth('2027-02', 31)).toBe('2027-02-28')
    expect(dateInMonth('2026-11', 10)).toBe('2026-11-10')
  })
})

describe('contas a pagar', () => {
  const luz: RecurringExpense = {
    id: 'luz', description: 'Luz', type: 'Moradia', amount: 180, active: true, createdAt: '', dueDay: 10,
  }

  it('despesa fixa com vencimento é lançada como conta a pagar', () => {
    const changes = launchRecurring(base(), '2026-12', [luz])
    const put = changes.find((c) => c.op === 'putTransaction')
    expect(put?.op === 'putTransaction' && put.value).toMatchObject({ dueDate: '2026-12-10', paid: false })
  })

  it('ordena: atrasada, vence hoje, próximas; pagas por último', () => {
    const bills = billsFor(
      [
        tx({ id: 'paga', dueDate: '2026-11-01', paid: true }),
        tx({ id: 'depois', dueDate: '2026-11-25' }),
        tx({ id: 'hoje', dueDate: '2026-11-15' }),
        tx({ id: 'atrasada', dueDate: '2026-11-12' }),
        tx({ id: 'sem-vencimento' }),
      ],
      '2026-11-15',
    )
    expect(bills.map((b) => [b.tx.id, b.status])).toEqual([
      ['atrasada', 'overdue'],
      ['hoje', 'today'],
      ['depois', 'later'],
      ['paga', 'paid'],
    ])
  })
})

describe('compromissos dos próximos meses', () => {
  it('soma parcelas já lançadas e as fixas que ainda vão entrar', () => {
    const d = base({
      transactions: buildInstallments({ kind: 'expense', type: 'Lazer' }, 300, 3, '2026-11', 5, 'g'),
      recurring: [
        { id: 'r', description: 'Aluguel', type: 'Moradia', amount: 1500, active: true, createdAt: '' },
        { id: 'p', description: 'Pausada', type: 'Lazer', amount: 99, active: false, createdAt: '' },
      ],
    })
    const [dez, jan, fev] = commitmentsAhead(d, 3)
    expect(dez).toMatchObject({ month: '2026-12', installments: 100, fixed: 1500, total: 1600, income: 5000 })
    expect(jan.total).toBe(1600)
    expect(fev).toMatchObject({ installments: 0, total: 1500 })
  })
})

describe('resgate e rendimento', () => {
  it('resgate volta para o saldo do mês e sai do valor investido', () => {
    const inv = tx({
      kind: 'investment',
      type: 'Renda Fixa',
      amount: 1000,
      month: '2026-10',
      yields: [{ id: 'y', amount: 30, createdAt: '' }],
      withdrawals: [{ id: 'w', amount: 400, createdAt: '', month: '2026-11' }],
    })
    expect(getTotalValue(inv)).toBe(630)
    const s = summarizeMonth(base({ transactions: [inv, tx({ amount: 1000 })] }), '2026-11')
    expect(s.withdrawn).toBe(400)
    expect(s.balance).toBe(5000 + 400 - 1000)
    expect(s.investedToDate).toBe(630)
  })

  it('taxa de poupança: parte da renda que não foi gasta', () => {
    const s = summarizeMonth(base({ transactions: [tx({ amount: 3000 })] }), '2026-11')
    expect(s.savingsRate).toBe(40)
    expect(summarizeMonth(base({ settings: { defaultSalary: 0 } as AppData['settings'] }), '2026-11').savingsRate).toBeNull()
  })
})

describe('metas', () => {
  const viagem: Goal = { id: 'v', name: 'Viagem', kind: 'custom', target: 6000, deadline: '2027-04', createdAt: '' }

  it('progresso vem dos investimentos ligados à meta e sugere quanto guardar por mês', () => {
    const d = base({
      goals: [viagem],
      transactions: [
        tx({ kind: 'investment', type: 'Renda Fixa', amount: 1000, goalId: 'v' }),
        tx({ kind: 'investment', type: 'Renda Fixa', amount: 9999 }),
      ],
    })
    const p = goalProgress(viagem, d)
    expect(p.saved).toBe(1000)
    expect(p.monthsLeft).toBe(6)
    expect(p.perMonth).toBeCloseTo(5000 / 6)
    expect(p.done).toBe(false)
  })

  it('reserva de emergência acompanha a média de gastos', () => {
    const reserva: Goal = { id: 'e', name: 'Reserva', kind: 'emergency', target: 1, months: 6, createdAt: '' }
    const d = base({
      goals: [reserva],
      transactions: [
        tx({ amount: 2000, month: '2026-09' }),
        tx({ amount: 3000, month: '2026-10' }),
        tx({ amount: 4000, month: '2026-11' }),
        tx({ amount: 99999, month: '2026-12' }),
      ],
    })
    expect(averageMonthlyExpenses(d, '2026-11')).toBe(3000)
    /* o mês aberto ainda está enchendo: a meta usa a média dos meses fechados (set e out) */
    expect(goalProgress(reserva, d).target).toBe(15000)
    expect(goalProgress(reserva, base()).target).toBe(1)
  })
})

describe('fluxo de caixa', () => {
  it('meses antes do primeiro registro ficam vazios, sem salário desenhado', async () => {
    const { cashFlow } = await import('./finance')
    const d = base({ transactions: [tx({ amount: 1000, month: '2026-10' }), tx({ amount: 500 })] })
    const [, , , , out, nov] = cashFlow(d, '2026-11', 6)
    expect(cashFlow(d, '2026-11', 6)[0]).toMatchObject({ income: 0, savingsRate: null })
    expect(out).toMatchObject({ income: 5000, expenses: 1000, savingsRate: 80 })
    expect(nov.savingsRate).toBe(90)
  })
})
