import { useEffect, useMemo, useRef, useState } from 'react'
import { EmptyState } from '../components/EmptyState'
import { ExportButton } from '../components/ExportButton'
import { CATEGORIES, categoryForType } from '../utils/categories'
import { formatCurrencyShort, formatDateShort } from '../utils/format'
import { formatMonthLabel, type MonthKey } from '../utils/months'
import { getTotalValue, sumTotalValue } from '../utils/totals'
import type { Transaction } from '../types'

/* 'YYYY-MM-DD' in local time — `toISOString` would shift the day in UTC-3. */
const todayInput = (): string => {
  const d = new Date()
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

/* Noon avoids the date drifting a day when the ISO string is read back. */
const toISO = (dateInput: string): string =>
  new Date(`${dateInput}T12:00:00`).toISOString()

interface Props {
  expenses: Transaction[]
  selectedMonth: MonthKey
  activeMonth: MonthKey
  isMonthOpen: boolean
  onAdd: (expense: Transaction) => void
  onRemove: (id: string) => void
  onGoToActiveMonth: () => void
}

export function ExpensesView({
  expenses,
  selectedMonth,
  activeMonth,
  isMonthOpen,
  onAdd,
  onRemove,
  onGoToActiveMonth,
}: Props) {
  const [description, setDescription] = useState('')
  const [amount, setAmount] = useState('')
  const [date, setDate] = useState(todayInput)
  const [category, setCategory] = useState(CATEGORIES[1].key)
  const descRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (isMonthOpen) descRef.current?.focus()
  }, [isMonthOpen])

  const total = useMemo(() => sumTotalValue(expenses), [expenses])
  const sorted = useMemo(
    () => [...expenses].sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    [expenses],
  )

  const parsedAmount = Number.parseFloat(amount.replace(',', '.'))
  const canSubmit = description.trim().length > 0 && parsedAmount > 0

  const submit = () => {
    if (!canSubmit) return
    const label = CATEGORIES.find((c) => c.key === category)?.label ?? 'Outros'
    onAdd({
      id: crypto.randomUUID(),
      kind: 'expense',
      type: label,
      description: description.trim(),
      amount: parsedAmount,
      createdAt: toISO(date),
    })
    setDescription('')
    setAmount('')
    descRef.current?.focus()
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[340px_1fr] gap-4 max-w-[1120px] items-start animate-fade-up">
      {isMonthOpen ? (
        <form
          onSubmit={(e) => {
            e.preventDefault()
            submit()
          }}
          className="card p-5 sm:p-6 lg:sticky lg:top-0"
        >
          <h3 className="card-title mb-[18px]">Adicionar despesa</h3>

          <label className="field-label" htmlFor="desc">
            Descrição
          </label>
          <input
            id="desc"
            ref={descRef}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Ex: Mercado da semana"
            className="field"
          />

          <div className="flex gap-2.5 mt-3.5">
            <div className="flex-1">
              <label className="field-label" htmlFor="amount">
                Valor (R$)
              </label>
              <input
                id="amount"
                type="number"
                step="0.01"
                min="0"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="0,00"
                className="field"
              />
            </div>
            <div className="flex-1">
              <label className="field-label" htmlFor="date">
                Data
              </label>
              <input
                id="date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="field"
              />
            </div>
          </div>

          <label className="field-label mt-3.5">Categoria</label>
          <div className="flex flex-wrap gap-2">
            {CATEGORIES.map((c) => {
              const active = category === c.key
              return (
                <button
                  key={c.key}
                  type="button"
                  onClick={() => setCategory(c.key)}
                  className="rounded-[9px] px-3 py-[7px] text-[12.5px] border transition-colors duration-150"
                  style={{
                    borderColor: active ? c.color : '#e6e5df',
                    background: active ? c.soft : '#fff',
                    color: active ? c.color : '#5f646d',
                    fontWeight: active ? 600 : 500,
                  }}
                >
                  {c.label}
                </button>
              )
            })}
          </div>

          <button
            type="submit"
            disabled={!canSubmit}
            className="w-full mt-5 bg-money-out hover:bg-[#d24940] text-white rounded-[11px] py-[13px]
                       text-sm font-semibold transition-colors duration-150
                       disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-money-out"
          >
            Registrar despesa
          </button>
        </form>
      ) : (
        <div className="card p-5 sm:p-6 lg:sticky lg:top-0">
          <h3 className="card-title">Mês fechado</h3>
          <p className="text-[13.5px] text-[#797e88] mt-1.5 capitalize">
            {formatMonthLabel(selectedMonth)} já foi fechado.
          </p>
          <p className="text-[13px] text-ink-faint mt-3">
            Novas despesas entram no mês aberto. Você ainda pode consultar e remover lançamentos
            deste mês.
          </p>
          <button
            type="button"
            onClick={onGoToActiveMonth}
            className="w-full mt-5 bg-night hover:bg-black text-white rounded-[11px] py-[13px]
                       text-sm font-semibold transition-colors duration-150 capitalize"
          >
            Ir para {formatMonthLabel(activeMonth)}
          </button>
        </div>
      )}

      <div className="card px-5 sm:px-6 pt-2 pb-3">
        <div className="flex flex-wrap items-center justify-between gap-2 py-4 border-b border-[#f1f0ea]">
          <h3 className="card-title">
            Histórico · {expenses.length} {expenses.length === 1 ? 'lançamento' : 'lançamentos'}
          </h3>
          <div className="flex items-center gap-3">
            <ExportButton items={sorted} filenamePrefix={`despesas-${selectedMonth}`} />
            <span className="font-display font-semibold text-[15px] text-money-out">
              {formatCurrencyShort(total)}
            </span>
          </div>
        </div>

        {sorted.length === 0 ? (
          <EmptyState
            title={`Nenhuma despesa em ${formatMonthLabel(selectedMonth)}`}
            subtitle={
              isMonthOpen
                ? 'Use o formulário ao lado para adicionar a primeira.'
                : 'Este mês foi fechado sem lançamentos.'
            }
          />
        ) : (
          sorted.map((t) => {
            const cat = categoryForType(t.type)
            return (
              <div
                key={t.id}
                className="group flex items-center gap-[13px] py-[13px] border-b border-line-soft
                           last:border-0 hover:bg-[#fcfcfa] transition-colors duration-150"
              >
                <span
                  className="w-[38px] h-[38px] rounded-[11px] flex-none flex items-center
                             justify-center text-base"
                  style={{ background: cat.soft, color: cat.color }}
                >
                  {cat.icon}
                </span>
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-medium truncate">{t.description || cat.label}</div>
                  <div className="text-xs text-ink-faint mt-0.5">
                    {cat.label} · {formatDateShort(t.createdAt)}
                  </div>
                </div>
                <span className="font-display font-semibold text-[14.5px] text-money-out">
                  −{formatCurrencyShort(getTotalValue(t))}
                </span>
                <button
                  type="button"
                  onClick={() => onRemove(t.id)}
                  title="Remover"
                  aria-label={`Remover ${t.description || cat.label}`}
                  /* Always visible on touch — there is no hover to reveal it. */
                  className="text-[#c4c3bc] hover:text-money-out text-xl leading-none px-2 py-1 -mr-1
                             lg:opacity-0 lg:group-hover:opacity-100 focus:opacity-100
                             transition-all duration-150"
                >
                  ×
                </button>
              </div>
            )
          })
        )}
      </div>
    </div>
  )
}
