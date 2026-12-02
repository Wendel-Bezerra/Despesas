import { toast } from '../components/Toast'
import { changesFor } from './changes'
import type { Repository } from './repository'
import {
  buildInstallments,
  closeMonthChanges,
  installmentGroup,
  launchRecurring,
  monthRecord,
} from '../utils/finance'
import type { CustomCategory } from '../utils/categories'
import { formatMonthLabel } from '../utils/months'
import { formatCurrency } from '../utils/format'
import type {
  AppData,
  Change,
  CreditCard,
  Goal,
  IncomeEntry,
  MonthKey,
  RecurringExpense,
  Transaction,
} from '../types'

export type Actions = ReturnType<typeof createActions>

/* `get` returns the latest data — actions never close over a stale snapshot. */
export const createActions = (repo: Repository, get: () => AppData) => {
  const send = (changes: Change[]) => {
    if (changes.length === 0) return
    repo.apply(changes).catch((err: unknown) => {
      console.error(err)
      toast('Não foi possível salvar. Tente de novo.', { tone: 'error' })
    })
  }

  return {
    /* New records are stamped with the open month so they stay grouped after it closes.
       A card purchase may carry a later month — the fatura it will be paid in. */
    addTransaction(t: Transaction) {
      const active = get().settings.activeMonth
      const month = t.month && t.month > active ? t.month : active
      send([{ op: 'putTransaction', value: { ...t, month } }])
      if (month !== active) toast(`Lançada na fatura de ${formatMonthLabel(month)}`)
    },

    updateTransaction(t: Transaction) {
      send([{ op: 'putTransaction', value: t }])
      toast('Alteração salva')
    },

    /* A purchase split into `count` parcels, the first one in the open month (or in the card's
       next fatura, when `firstMonth` is later). */
    addInstallments(
      base: Omit<Transaction, 'id' | 'amount' | 'month' | 'createdAt' | 'installment'>,
      total: number,
      count: number,
      day: number,
      firstMonth?: MonthKey,
    ) {
      const active = get().settings.activeMonth
      const first = firstMonth && firstMonth > active ? firstMonth : active
      const parcels = buildInstallments(base, total, count, first, day)
      send(parcels.map((value): Change => ({ op: 'putTransaction', value })))
      toast(
        first === active
          ? `Compra lançada em ${count} parcelas`
          : `${count} parcelas, a 1ª na fatura de ${formatMonthLabel(first)}`,
      )
    },

    /* Statement import: each record already carries its own month (date month or card fatura). */
    importTransactions(list: Transaction[]) {
      if (list.length === 0) return
      send(list.map((value): Change => ({ op: 'putTransaction', value })))
      toast(`${list.length} ${list.length === 1 ? 'lançamento importado' : 'lançamentos importados'}`, {
        action: {
          label: 'Desfazer',
          onClick: () => send(list.map((t): Change => ({ op: 'deleteTransaction', id: t.id }))),
        },
      })
    },

    toggleFaturaPaid(cardId: string, month: MonthKey) {
      const data = get()
      const rec = monthRecord(data, month)
      const paid = new Set(rec.cardsPaid ?? [])
      if (paid.has(cardId)) paid.delete(cardId)
      else paid.add(cardId)
      send([{ op: 'putMonth', key: month, value: { ...rec, cardsPaid: [...paid] } }])
    },

    saveCard(card: CreditCard) {
      const s = get().settings
      const list = s.cards ?? []
      const exists = list.some((c) => c.id === card.id)
      send([
        {
          op: 'putSettings',
          value: { ...s, cards: exists ? list.map((c) => (c.id === card.id ? card : c)) : [...list, card] },
        },
      ])
    },

    /* Purchases keep their cardId; they just stop being grouped into a fatura. */
    removeCard(id: string) {
      const s = get().settings
      send([{ op: 'putSettings', value: { ...s, cards: (s.cards ?? []).filter((c) => c.id !== id) } }])
      toast('Cartão removido', {
        action: { label: 'Desfazer', onClick: () => send([{ op: 'putSettings', value: s }]) },
      })
    },

    /* Removing a parcel removes the whole purchase — a half-deleted purchase is never what you want. */
    removeTransaction(id: string) {
      const data = get()
      const t = data.transactions.find((x) => x.id === id)
      if (!t) return
      const group = t.installment ? installmentGroup(data, t.installment.group) : [t]
      send(group.map((x): Change => ({ op: 'deleteTransaction', id: x.id })))
      const what =
        group.length > 1
          ? `Compra parcelada removida (${group.length} parcelas)`
          : t.kind === 'expense'
            ? 'Despesa removida'
            : 'Investimento removido'
      toast(what, {
        action: {
          label: 'Desfazer',
          onClick: () => send(group.map((value): Change => ({ op: 'putTransaction', value }))),
        },
      })
    },

    togglePaid(id: string) {
      const t = get().transactions.find((x) => x.id === id)
      if (!t) return
      send([{ op: 'putTransaction', value: { ...t, paid: !t.paid } }])
    },

    /* Yields and withdrawals are stamped with the open month — that's where a withdrawal returns. */
    addYield(id: string, amount: number) {
      const data = get()
      const t = data.transactions.find((x) => x.id === id)
      if (!t) return
      const entry = {
        id: crypto.randomUUID(),
        amount,
        createdAt: new Date().toISOString(),
        month: data.settings.activeMonth,
      }
      send([{ op: 'putTransaction', value: { ...t, yields: [...(t.yields ?? []), entry] } }])
      toast('Rendimento lançado')
    },

    removeYield(id: string, entryId: string) {
      const t = get().transactions.find((x) => x.id === id)
      if (!t) return
      send([
        { op: 'putTransaction', value: { ...t, yields: (t.yields ?? []).filter((y) => y.id !== entryId) } },
      ])
    },

    withdraw(id: string, amount: number) {
      const data = get()
      const t = data.transactions.find((x) => x.id === id)
      if (!t) return
      const entry = {
        id: crypto.randomUUID(),
        amount,
        createdAt: new Date().toISOString(),
        month: data.settings.activeMonth,
      }
      send([
        { op: 'putTransaction', value: { ...t, withdrawals: [...(t.withdrawals ?? []), entry] } },
      ])
      toast('Resgate lançado — o valor voltou para o saldo do mês')
    },

    removeWithdrawal(id: string, entryId: string) {
      const t = get().transactions.find((x) => x.id === id)
      if (!t) return
      send([
        {
          op: 'putTransaction',
          value: { ...t, withdrawals: (t.withdrawals ?? []).filter((w) => w.id !== entryId) },
        },
      ])
    },

    saveGoal(goal: Goal) {
      send([{ op: 'putGoal', value: goal }])
    },

    /* The money saved stays in the carteira; it just stops being tagged to the goal. */
    removeGoal(id: string) {
      const data = get()
      const goal = data.goals.find((g) => g.id === id)
      if (!goal) return
      const linked = data.transactions.filter((t) => t.goalId === id)
      send([
        { op: 'deleteGoal', id },
        ...linked.map((t): Change => ({ op: 'putTransaction', value: { ...t, goalId: undefined } })),
      ])
      toast('Meta removida', {
        action: {
          label: 'Desfazer',
          onClick: () =>
            send([
              { op: 'putGoal', value: goal },
              ...linked.map((value): Change => ({ op: 'putTransaction', value })),
            ]),
        },
      })
    },

    closeMonth() {
      const changes = closeMonthChanges(get())
      send(changes)
      const yields = changes.reduce(
        (s, c) =>
          c.op === 'putTransaction' && c.value.kind === 'investment'
            ? s + (c.value.yields?.slice(-1)[0]?.amount ?? 0)
            : s,
        0,
      )
      if (yields > 0) toast(`Rendimento do mês creditado: +${formatCurrency(yields)}`)
    },

    /* Applies to the open month and every month after it; closed months keep their snapshot. */
    saveSalary(value: number) {
      const data = get()
      const key = data.settings.activeMonth
      send([
        { op: 'putMonth', key, value: { ...monthRecord(data, key), salary: value } },
        { op: 'putSettings', value: { ...data.settings, defaultSalary: value } },
      ])
    },

    addExtraIncome(description: string, amount: number) {
      const data = get()
      const key = data.settings.activeMonth
      const rec = monthRecord(data, key)
      const entry: IncomeEntry = { id: crypto.randomUUID(), description, amount }
      send([{ op: 'putMonth', key, value: { ...rec, extras: [...(rec.extras ?? []), entry] } }])
    },

    removeExtraIncome(id: string) {
      const data = get()
      const key = data.settings.activeMonth
      const rec = monthRecord(data, key)
      send([
        { op: 'putMonth', key, value: { ...rec, extras: (rec.extras ?? []).filter((e) => e.id !== id) } },
      ])
    },

    saveRecurring(r: RecurringExpense, launchNow: boolean) {
      const data = get()
      const changes: Change[] = [{ op: 'putRecurring', value: r }]
      if (launchNow) changes.push(...launchRecurring(data, data.settings.activeMonth, [r]))
      send(changes)
    },

    removeRecurring(id: string) {
      const r = get().recurring.find((x) => x.id === id)
      if (!r) return
      send([{ op: 'deleteRecurring', id }])
      toast('Despesa fixa removida', {
        action: { label: 'Desfazer', onClick: () => send([{ op: 'putRecurring', value: r }]) },
      })
    },

    saveCategory(cat: CustomCategory) {
      const s = get().settings
      const list = s.customCategories ?? []
      const exists = list.some((c) => c.key === cat.key)
      send([
        {
          op: 'putSettings',
          value: {
            ...s,
            customCategories: exists ? list.map((c) => (c.key === cat.key ? cat : c)) : [...list, cat],
          },
        },
      ])
    },

    /* Expenses keep their label; they just show up under "Outros" until the category comes back. */
    removeCategory(key: string) {
      const s = get().settings
      const prev = s
      const budgets = { ...s.budgets }
      delete budgets[key]
      send([
        {
          op: 'putSettings',
          value: { ...s, budgets, customCategories: (s.customCategories ?? []).filter((c) => c.key !== key) },
        },
      ])
      toast('Categoria removida', {
        action: { label: 'Desfazer', onClick: () => send([{ op: 'putSettings', value: prev }]) },
      })
    },

    toggleCategoryHidden(key: string) {
      const s = get().settings
      const hidden = new Set(s.hiddenCategories ?? [])
      if (hidden.has(key)) hidden.delete(key)
      else hidden.add(key)
      send([{ op: 'putSettings', value: { ...s, hiddenCategories: [...hidden] } }])
    },

    /* CDI in % per year, used by investments that pay a % of it. 0 clears it. */
    setCdiAnnual(value: number) {
      const { cdiAnnual: _old, ...rest } = get().settings
      send([{ op: 'putSettings', value: value > 0 ? { ...rest, cdiAnnual: value } : rest }])
    },

    setBudget(categoryKey: string, limit: number) {
      const s = get().settings
      const budgets = { ...s.budgets }
      if (limit > 0) budgets[categoryKey] = limit
      else delete budgets[categoryKey]
      send([{ op: 'putSettings', value: { ...s, budgets } }])
    },

    /* Restore replaces everything: what isn't in the backup is deleted. */
    replaceAll(next: AppData) {
      const cur = get()
      const changes: Change[] = [
        ...cur.transactions.map((t): Change => ({ op: 'deleteTransaction', id: t.id })),
        ...cur.recurring.map((r): Change => ({ op: 'deleteRecurring', id: r.id })),
        ...cur.goals.map((g): Change => ({ op: 'deleteGoal', id: g.id })),
        ...Object.keys(cur.months).map((key): Change => ({ op: 'deleteMonth', key })),
        ...changesFor(next),
      ]
      send(changes)
    },
  }
}
