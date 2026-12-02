import { useEffect, useState } from 'react'
import type { Actions } from '../../data/actions'
import { formatMoneyInput, parseMoney } from '../../utils/money'
import { INVESTMENT_TYPES, daysInMonth, effectiveRate, isCdiLinked } from '../../utils/investments'
import { dateInputToISO, toDateInput, type MonthKey } from '../../utils/months'
import type { Transaction } from '../../types'

/* 'rate': fixed % per month. 'cdi': a % of the CDI kept in settings. */
export type RateMode = 'rate' | 'cdi'

export const decimalInput = (n?: number): string => (n ? String(n).replace('.', ',') : '')

/* Today, kept inside the open month — that's the month whose salary pays for it. */
const defaultDate = (month: MonthKey): string => {
  const today = toDateInput(new Date())
  if (today.startsWith(month)) return today
  /* A month has 28+ days, so its last day never needs zero-padding. */
  return today < month ? `${month}-01` : `${month}-${daysInMonth(month)}`
}

interface Params {
  investments: Transaction[]
  activeMonth: MonthKey
  cdiAnnual?: number
  actions: Actions
}

/* State of the "Novo investimento" / edit form. Lives in the view because the form unmounts on closed months. */
export function useInvestmentForm({ investments, activeMonth, cdiAnnual, actions }: Params) {
  const [editing, setEditing] = useState<Transaction | null>(null)
  const [name, setName] = useState('')
  const [type, setType] = useState<string>(INVESTMENT_TYPES[0])
  const [amount, setAmount] = useState('')
  const [rate, setRate] = useState('')
  const [rateMode, setRateMode] = useState<RateMode>('rate')
  const [goalId, setGoalId] = useState('')
  const [date, setDate] = useState(() => defaultDate(activeMonth))

  const parsedAmount = parseMoney(amount)
  const parsedRate = parseMoney(rate)
  const canSubmit = name.trim().length > 0 && parsedAmount > 0
  const validRate = Number.isFinite(parsedRate) && parsedRate > 0 ? parsedRate : 0
  /* What the form would earn per month, in % — fixed, or its share of the CDI. */
  const formRate = effectiveRate(
    rateMode === 'cdi' ? { cdiPercent: validRate } : { rate: validRate },
    cdiAnnual,
  )

  useEffect(() => {
    if (editing && !investments.some((i) => i.id === editing.id)) setEditing(null)
  }, [investments, editing])

  const resetForm = () => {
    setEditing(null)
    setName('')
    setAmount('')
    setRate('')
    setRateMode('rate')
    setGoalId('')
    setDate(defaultDate(activeMonth))
  }

  const startEdit = (t: Transaction) => {
    setEditing(t)
    setName(t.description ?? '')
    setType(t.type)
    setAmount(formatMoneyInput(t.amount))
    setRateMode(isCdiLinked(t) ? 'cdi' : 'rate')
    setRate(decimalInput(isCdiLinked(t) ? t.cdiPercent : t.rate))
    setGoalId(t.goalId ?? '')
    setDate(toDateInput(new Date(t.createdAt)))
  }

  const submit = () => {
    if (!canSubmit) return
    const fields = {
      type,
      description: name.trim(),
      amount: parsedAmount,
      /* Either a fixed rate or a % of the CDI, never both. */
      rate: rateMode === 'rate' ? validRate : 0,
      cdiPercent: rateMode === 'cdi' && validRate > 0 ? validRate : undefined,
      goalId: goalId || undefined,
      createdAt: dateInputToISO(date),
    }
    if (editing) {
      actions.updateTransaction({ ...editing, ...fields })
    } else {
      actions.addTransaction({
        id: crypto.randomUUID(),
        kind: 'investment',
        ...fields,
      })
    }
    resetForm()
  }

  return {
    editing,
    name,
    setName,
    type,
    setType,
    amount,
    setAmount,
    rate,
    setRate,
    rateMode,
    setRateMode,
    goalId,
    setGoalId,
    date,
    setDate,
    canSubmit,
    validRate,
    formRate,
    resetForm,
    startEdit,
    submit,
  }
}

export type InvestmentFormState = ReturnType<typeof useInvestmentForm>
