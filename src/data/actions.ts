import { toast } from '../components/Toast'
import { changesFor } from './changes'
import type { Repository } from './repository'
import { closeMonthChanges, launchRecurring, monthRecord } from '../utils/finance'
import type { AppData, Change, IncomeEntry, RecurringExpense, Transaction } from '../types'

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
    /* New records are stamped with the open month so they stay grouped after it closes. */
    addTransaction(t: Transaction) {
      send([{ op: 'putTransaction', value: { ...t, month: get().settings.activeMonth } }])
    },

    updateTransaction(t: Transaction) {
      send([{ op: 'putTransaction', value: t }])
      toast('Alteração salva')
    },

    removeTransaction(id: string) {
      const t = get().transactions.find((x) => x.id === id)
      if (!t) return
      send([{ op: 'deleteTransaction', id }])
      const what = t.kind === 'expense' ? 'Despesa removida' : 'Investimento removido'
      toast(what, {
        action: { label: 'Desfazer', onClick: () => send([{ op: 'putTransaction', value: t }]) },
      })
    },

    addYield(id: string, amount: number) {
      const t = get().transactions.find((x) => x.id === id)
      if (!t) return
      const entry = { id: crypto.randomUUID(), amount, createdAt: new Date().toISOString() }
      send([{ op: 'putTransaction', value: { ...t, yields: [...(t.yields ?? []), entry] } }])
    },

    closeMonth() {
      send(closeMonthChanges(get()))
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
        ...Object.keys(cur.months).map((key): Change => ({ op: 'deleteMonth', key })),
        ...changesFor(next),
      ]
      send(changes)
    },
  }
}
