import { currentMonthKey } from '../utils/months'
import type { AppData, Change } from '../types'

export const emptyData = (): AppData => ({
  settings: { activeMonth: currentMonthKey(), defaultSalary: 0, budgets: {} },
  transactions: [],
  months: {},
  recurring: [],
  goals: [],
})

/* Pure: same semantics the Firestore batch has, so local and cloud behave alike. */
export const applyChanges = (data: AppData, changes: Change[]): AppData => {
  let { settings, transactions, months, recurring, goals } = data
  for (const c of changes) {
    switch (c.op) {
      case 'putTransaction': {
        const i = transactions.findIndex((t) => t.id === c.value.id)
        transactions =
          i === -1
            ? [c.value, ...transactions]
            : transactions.map((t, j) => (j === i ? c.value : t))
        break
      }
      case 'deleteTransaction':
        transactions = transactions.filter((t) => t.id !== c.id)
        break
      case 'putMonth':
        months = { ...months, [c.key]: c.value }
        break
      case 'deleteMonth':
        months = Object.fromEntries(Object.entries(months).filter(([k]) => k !== c.key))
        break
      case 'putSettings':
        settings = c.value
        break
      case 'putRecurring': {
        const i = recurring.findIndex((r) => r.id === c.value.id)
        recurring =
          i === -1 ? [...recurring, c.value] : recurring.map((r, j) => (j === i ? c.value : r))
        break
      }
      case 'deleteRecurring':
        recurring = recurring.filter((r) => r.id !== c.id)
        break
      case 'putGoal': {
        const i = goals.findIndex((g) => g.id === c.value.id)
        goals = i === -1 ? [...goals, c.value] : goals.map((g, j) => (j === i ? c.value : g))
        break
      }
      case 'deleteGoal':
        goals = goals.filter((g) => g.id !== c.id)
        break
    }
  }
  return { settings, transactions, months, recurring, goals }
}

/* Every change needed to turn an empty store into `data` — used by import and restore. */
export const changesFor = (data: AppData): Change[] => [
  { op: 'putSettings', value: data.settings },
  ...data.transactions.map((value): Change => ({ op: 'putTransaction', value })),
  ...Object.entries(data.months).map(([key, value]): Change => ({ op: 'putMonth', key, value })),
  ...data.recurring.map((value): Change => ({ op: 'putRecurring', value })),
  ...data.goals.map((value): Change => ({ op: 'putGoal', value })),
]

export const hasContent = (data: AppData): boolean =>
  data.transactions.length > 0 ||
  data.recurring.length > 0 ||
  data.goals.length > 0 ||
  data.settings.defaultSalary > 0 ||
  Object.keys(data.months).length > 0
