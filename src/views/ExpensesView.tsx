import { useEffect, useState } from 'react'
import { FaturasCard } from '../components/FaturasCard'
import { ImportDialog } from '../components/ImportDialog'
import type { Actions } from '../data/actions'
import type { MonthKey } from '../utils/months'
import type { AppData, Transaction } from '../types'
import { ClosedMonthCard } from './expenses/ClosedMonthCard'
import { ExpenseForm } from './expenses/ExpenseForm'
import { ExpenseHistory } from './expenses/ExpenseHistory'
import { useExpenseForm } from './expenses/useExpenseForm'

/* DashboardView imports it from here. */
export { PaidToggle } from './expenses/PaidToggle'

interface Props {
  data: AppData
  expenses: Transaction[]
  budgets: Record<string, number>
  selectedMonth: MonthKey
  activeMonth: MonthKey
  isMonthOpen: boolean
  actions: Actions
  onGoToActiveMonth: () => void
  /* Tells the shell whether the form is in view, so it can hide the quick-add button. */
  onFormVisible?: (visible: boolean) => void
}

export function ExpensesView({
  data,
  expenses,
  budgets,
  selectedMonth,
  activeMonth,
  isMonthOpen,
  actions,
  onGoToActiveMonth,
  onFormVisible,
}: Props) {
  const form = useExpenseForm({ data, expenses, budgets, activeMonth, isMonthOpen, actions })
  const { editing, formRef } = form
  const [importing, setImporting] = useState(false)

  const showForm = isMonthOpen || editing

  /* On a phone the form scrolls away under a long history — then the quick-add button is useful. */
  const hasForm = !!showForm
  useEffect(() => {
    const el = formRef.current
    if (!hasForm || !el || !onFormVisible) return
    if (typeof IntersectionObserver === 'undefined') {
      onFormVisible(true)
      return () => onFormVisible(false)
    }
    const io = new IntersectionObserver(([entry]) => onFormVisible(entry.isIntersecting), {
      threshold: 0.25,
    })
    io.observe(el)
    return () => {
      io.disconnect()
      onFormVisible(false)
    }
  }, [hasForm, onFormVisible])

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[340px_1fr] gap-4 max-w-[1120px] items-start animate-fade-up">
      <div className="flex flex-col gap-4">
        {showForm ? (
          <ExpenseForm form={form} />
        ) : (
          <ClosedMonthCard
            selectedMonth={selectedMonth}
            activeMonth={activeMonth}
            onGoToActiveMonth={onGoToActiveMonth}
          />
        )}
        <FaturasCard data={data} actions={actions} />
      </div>

      {importing && (
        <ImportDialog data={data} actions={actions} onClose={() => setImporting(false)} />
      )}

      <ExpenseHistory
        expenses={expenses}
        cards={form.cards}
        selectedMonth={selectedMonth}
        isMonthOpen={isMonthOpen}
        editing={editing}
        startEdit={form.startEdit}
        actions={actions}
        onImport={() => setImporting(true)}
      />
    </div>
  )
}
