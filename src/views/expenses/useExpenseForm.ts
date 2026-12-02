import { useEffect, useMemo, useRef, useState } from 'react'
import type { Actions } from '../../data/actions'
import { useSmartFill } from '../../components/ExpenseFields'
import { faturaMonth } from '../../utils/cards'
import { categoryForType, categoryLabel } from '../../utils/categories'
import { formatMoneyInput, parseMoney } from '../../utils/money'
import { buildExpense, lastMethod, rememberMethod } from '../../utils/expense'
import { dateInputToISO, toDateInput, type MonthKey } from '../../utils/months'
import { paymentOf } from '../../utils/payment'
import { getTotalValue } from '../../utils/totals'
import type { AppData, PaymentMethod, Transaction } from '../../types'

interface Args {
  data: AppData
  expenses: Transaction[]
  budgets: Record<string, number>
  activeMonth: MonthKey
  isMonthOpen: boolean
  actions: Actions
}

/* Form state lives above the form itself: the history starts edits and marks the edited row. */
export function useExpenseForm({ data, expenses, budgets, activeMonth, isMonthOpen, actions }: Args) {
  const [editing, setEditing] = useState<Transaction | null>(null)
  const [description, setDescription] = useState('')
  const [amount, setAmount] = useState('')
  const [date, setDate] = useState(() => toDateInput(new Date()))
  const [category, setCategory] = useState('alimentacao')
  /* 1 = à vista */
  const [parcels, setParcels] = useState(1)
  const [method, setMethod] = useState<PaymentMethod>(lastMethod)
  /* Only with 'credito': '' = a card not registered in Ajustes (no fatura) */
  const [cardId, setCardId] = useState('')
  const cards = data.settings.cards ?? []
  const card = method === 'credito' ? cards.find((c) => c.id === cardId) : undefined
  const descRef = useRef<HTMLInputElement>(null)
  const formRef = useRef<HTMLFormElement>(null)
  /* Suggestions look at every month, not just the one on screen. */
  const allExpenses = useMemo(
    () => data.transactions.filter((t) => t.kind === 'expense'),
    [data.transactions],
  )
  const fill = useSmartFill(allExpenses, cards, (p) => {
    if (p.category !== undefined) setCategory(p.category)
    if (p.method !== undefined) setMethod(p.method)
    if (p.cardId !== undefined) setCardId(p.cardId)
  })

  useEffect(() => {
    if (isMonthOpen) descRef.current?.focus()
  }, [isMonthOpen])

  /* Leaving the month (or the record vanishing) drops the edit. */
  useEffect(() => {
    if (editing && !expenses.some((e) => e.id === editing.id)) setEditing(null)
  }, [expenses, editing])

  const spentInCategory = useMemo(
    () =>
      expenses
        .filter((e) => categoryForType(e.type).key === category && e.id !== editing?.id)
        .reduce((s, e) => s + getTotalValue(e), 0),
    [expenses, category, editing],
  )

  const parsedAmount = parseMoney(amount)
  const canSubmit = description.trim().length > 0 && parsedAmount > 0
  const limit = budgets[category] ?? 0
  const isSplit = !editing && parcels > 1
  /* With parcels, only the first one lands in this month's budget. */
  const targetMonth = card ? faturaMonth(card, date) : activeMonth
  const landsLater = !editing && targetMonth > activeMonth
  const thisMonthPart =
    parsedAmount > 0 && !landsLater ? (isSplit ? parsedAmount / parcels : parsedAmount) : 0
  const afterThis = spentInCategory + thisMonthPart

  const resetForm = () => {
    setEditing(null)
    setDescription('')
    setAmount('')
    setDate(toDateInput(new Date()))
    setParcels(1)
    fill.reset()
  }

  const startEdit = (t: Transaction) => {
    setEditing(t)
    fill.reset()
    setDescription(t.description ?? '')
    setAmount(formatMoneyInput(t.amount))
    setDate(toDateInput(new Date(t.createdAt)))
    setCategory(categoryForType(t.type).key)
    setCardId(t.cardId ?? '')
    setMethod(paymentOf(t) ?? lastMethod())
    descRef.current?.focus()
  }

  const submit = () => {
    if (!canSubmit) return
    /* Enter straight from the description: the lookup hasn't run on blur yet. An edit keeps
       what the record has. */
    const filled = editing ? {} : fill.resolve(description)
    const pay = filled.method ?? method
    const payCard =
      pay === 'credito' ? cards.find((c) => c.id === (filled.cardId ?? cardId)) : undefined
    const cat = filled.category ?? category
    const label = categoryLabel(cat)
    rememberMethod(pay)
    if (editing) {
      /* Moving a purchase to another card (or another day) can move it to another fatura. */
      const moved = payCard && (payCard.id !== editing.cardId || dateInputToISO(date) !== editing.createdAt)
      actions.updateTransaction({
        ...editing,
        type: label,
        description: description.trim(),
        amount: parsedAmount,
        createdAt: dateInputToISO(date),
        cardId: payCard?.id,
        method: pay,
        ...(moved && !editing.installment ? { month: faturaMonth(payCard, date) } : {}),
        /* Off the card, a purchase parked in a future fatura comes back to the open month. */
        ...(!payCard && editing.cardId && !editing.installment && (editing.month ?? '') > activeMonth
          ? { month: activeMonth }
          : {}),
      })
    } else if (isSplit) {
      actions.addInstallments(
        { kind: 'expense', type: label, description: description.trim(), cardId: payCard?.id, method: pay },
        parsedAmount,
        parcels,
        Number(date.slice(8, 10)),
        payCard ? faturaMonth(payCard, date) : undefined,
      )
    } else {
      actions.addTransaction(
        buildExpense({ description, amount: parsedAmount, category: cat, method: pay, card: payCard, date }),
      )
    }
    resetForm()
    /* After the reset renders: focusing now would blur the amount field while it still holds the
       old value, and its tidy-on-blur would put that value back. */
    setTimeout(() => descRef.current?.focus())
  }

  return {
    editing,
    description,
    setDescription,
    amount,
    setAmount,
    date,
    setDate,
    category,
    setCategory,
    parcels,
    setParcels,
    method,
    setMethod,
    cardId,
    setCardId,
    cards,
    card,
    descRef,
    formRef,
    allExpenses,
    fill,
    parsedAmount,
    canSubmit,
    limit,
    isSplit,
    targetMonth,
    landsLater,
    afterThis,
    resetForm,
    startEdit,
    submit,
  }
}

export type ExpenseFormState = ReturnType<typeof useExpenseForm>
