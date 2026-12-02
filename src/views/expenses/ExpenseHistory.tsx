import { useMemo, useState } from 'react'
import { EmptyState } from '../../components/EmptyState'
import { ExportButton } from '../../components/ExportButton'
import type { Actions } from '../../data/actions'
import { categoryForType, normalize } from '../../utils/categories'
import { todayISO } from '../../utils/finance'
import { formatCurrencyShort, formatDateShort } from '../../utils/format'
import { formatMonthLabel, type MonthKey } from '../../utils/months'
import { paymentBreakdown, paymentInfo, paymentLabel, paymentOf } from '../../utils/payment'
import { getTotalValue, sumTotalValue } from '../../utils/totals'
import type { CreditCard, PaymentMethod, Transaction } from '../../types'
import { PaidToggle } from './PaidToggle'

interface Props {
  expenses: Transaction[]
  cards: CreditCard[]
  selectedMonth: MonthKey
  isMonthOpen: boolean
  /* The record open in the form, to mark its row. */
  editing: Transaction | null
  startEdit: (t: Transaction) => void
  actions: Actions
  onImport: () => void
}

export function ExpenseHistory({
  expenses,
  cards,
  selectedMonth,
  isMonthOpen,
  editing,
  startEdit,
  actions,
  onImport,
}: Props) {
  const [query, setQuery] = useState('')
  /* History filter: '' = all, 'none' = older records without a method */
  const [payFilter, setPayFilter] = useState('')

  const total = useMemo(() => sumTotalValue(expenses), [expenses])
  const sorted = useMemo(
    () => [...expenses].sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    [expenses],
  )
  const byMethod = useMemo(() => paymentBreakdown(expenses), [expenses])
  const visible = useMemo(() => {
    const q = normalize(query)
    return sorted.filter(
      (t) =>
        (!payFilter || (paymentOf(t) ?? 'none') === payFilter) &&
        (!q || normalize(`${t.description ?? ''} ${t.type} ${paymentLabel(t, cards)}`).includes(q)),
    )
  }, [sorted, query, payFilter, cards])
  const visibleTotal = useMemo(() => sumTotalValue(visible), [visible])
  const today = todayISO()

  return (
    <div className="card px-5 sm:px-6 pt-2 pb-3">
      <div className="flex flex-wrap items-center justify-between gap-2 py-4 border-b border-line-soft">
        <h3 className="card-title">
          Histórico · {expenses.length} {expenses.length === 1 ? 'lançamento' : 'lançamentos'}
        </h3>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onImport}
            className="press border border-line-strong rounded-[9px] px-3 py-[6px] text-[12.5px] font-medium text-ink-muted bg-surface hover:text-ink"
          >
            Importar extrato
          </button>
          <ExportButton items={sorted} filenamePrefix={`despesas-${selectedMonth}`} />
          <span className="font-display font-semibold text-[15px] text-money-out tabular-nums">
            {formatCurrencyShort(payFilter || query ? visibleTotal : total)}
          </span>
        </div>
      </div>

      {byMethod.length > 1 && (
        <div className="flex gap-2 overflow-x-auto pt-3 pb-1 -mx-1 px-1" aria-label="Filtrar por forma de pagamento">
          {[{ key: '', label: 'Todas', color: '', amount: total }, ...byMethod].map((m) => {
            const active = payFilter === m.key
            return (
              <button
                key={m.key || 'all'}
                type="button"
                aria-pressed={active}
                onClick={() => setPayFilter(active ? '' : m.key)}
                className={`press flex-none flex items-center gap-1.5 rounded-full border px-3 py-[5px] text-[12px] whitespace-nowrap ${
                  active ? 'bg-night text-white border-night font-semibold' : 'border-line-strong text-ink-muted bg-surface hover:text-ink'
                }`}
              >
                {m.color && <span className="w-2 h-2 rounded-full" style={{ background: m.color }} />}
                {m.label}
                <span className={`tabular-nums ${active ? 'text-white/75' : 'text-ink-faint'}`}>
                  {formatCurrencyShort(m.amount)}
                </span>
              </button>
            )
          })}
        </div>
      )}

      {expenses.length > 5 && (
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Buscar por descrição ou categoria"
          aria-label="Buscar despesas"
          className="field mt-3 mb-1"
        />
      )}

      {sorted.length === 0 ? (
        <EmptyState
          title={`Nenhuma despesa em ${formatMonthLabel(selectedMonth)}`}
          subtitle={
            isMonthOpen
              ? 'Use o formulário ao lado para adicionar a primeira.'
              : 'Este mês foi fechado sem lançamentos.'
          }
        />
      ) : visible.length === 0 ? (
        <EmptyState
          title="Nada encontrado"
          subtitle={
            query
              ? `Nenhuma despesa com “${query}”${payFilter ? ` em ${paymentInfo(payFilter as PaymentMethod).label}` : ''}.`
              : 'Nenhuma despesa com essa forma de pagamento.'
          }
        />
      ) : (
        visible.map((t) => {
          const cat = categoryForType(t.type)
          const isEditing = editing?.id === t.id
          return (
            <div
              key={t.id}
              className={`group flex items-center gap-[13px] py-[13px] border-b border-line-soft
                         last:border-0 transition-colors duration-150 ${
                           isEditing ? 'bg-subtle' : 'hover:bg-subtle'
                         }`}
            >
              <button
                type="button"
                onClick={() => startEdit(t)}
                title="Editar"
                className="flex flex-1 min-w-0 items-center gap-[13px] text-left"
              >
                <span
                  className="w-[38px] h-[38px] rounded-[11px] flex-none flex items-center
                             justify-center text-base"
                  style={{ background: cat.soft, color: cat.color }}
                >
                  {cat.icon}
                </span>
                <span className="flex-1 min-w-0">
                  <span className="block text-sm font-medium truncate">
                    {t.description || cat.label}
                  </span>
                  <span className="block text-xs text-ink-faint mt-0.5">
                    {cat.label} · {formatDateShort(t.createdAt)}
                    {t.recurringId ? ' · fixa' : ''}
                    {t.installment ? ` · parcela ${t.installment.index}/${t.installment.count}` : ''}
                    {paymentOf(t) ? ` · ${paymentLabel(t, cards)}` : ''}
                  </span>
                </span>
                <span className="font-display font-semibold text-[14.5px] text-money-out tabular-nums">
                  −{formatCurrencyShort(getTotalValue(t))}
                </span>
              </button>
              {t.dueDate && <PaidToggle t={t} today={today} onToggle={actions.togglePaid} />}
              <button
                type="button"
                onClick={() => actions.removeTransaction(t.id)}
                title={t.installment ? 'Remover a compra inteira' : 'Remover'}
                aria-label={`Remover ${t.description || cat.label}`}
                /* Always visible on touch — there is no hover to reveal it. */
                className="press text-ink-ghost hover:text-money-out text-xl leading-none px-2 py-1 -mr-1
                           lg:opacity-0 lg:group-hover:opacity-100 focus:opacity-100"
              >
                ×
              </button>
            </div>
          )
        })
      )}
    </div>
  )
}
