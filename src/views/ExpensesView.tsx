import { useEffect, useMemo, useRef, useState } from 'react'
import { EmptyState } from '../components/EmptyState'
import { ExportButton } from '../components/ExportButton'
import { MoneyInput } from '../components/MoneyInput'
import type { Actions } from '../data/actions'
import { activeCategories, categoryForType, categoryLabel, normalize, softOf } from '../utils/categories'
import { billStatus, todayISO } from '../utils/finance'
import { formatCurrency, formatCurrencyShort, formatDateShort } from '../utils/format'
import { formatMoneyInput, parseMoney } from '../utils/money'
import { formatMonthLabel, type MonthKey } from '../utils/months'
import { getTotalValue, sumTotalValue } from '../utils/totals'
import { FaturasCard } from '../components/FaturasCard'
import { ImportDialog } from '../components/ImportDialog'
import { faturaMonth } from '../utils/cards'
import {
  PAYMENT_METHODS,
  isPaymentMethod,
  paymentBreakdown,
  paymentInfo,
  paymentLabel,
  paymentOf,
} from '../utils/payment'
import type { AppData, PaymentMethod, Transaction } from '../types'

/* The last method used is the likeliest next one — remembered per device. */
const METHOD_KEY = 'saldo:lastMethod'
const lastMethod = (): PaymentMethod => {
  const v = window.localStorage.getItem(METHOD_KEY)
  return isPaymentMethod(v) ? v : 'pix'
}

/* 'YYYY-MM-DD' in local time — `toISOString` would shift the day in UTC-3. */
const toDateInput = (d: Date): string => {
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

/* Noon avoids the date drifting a day when the ISO string is read back. */
const toISO = (dateInput: string): string => new Date(`${dateInput}T12:00:00`).toISOString()

interface Props {
  data: AppData
  expenses: Transaction[]
  budgets: Record<string, number>
  selectedMonth: MonthKey
  activeMonth: MonthKey
  isMonthOpen: boolean
  actions: Actions
  onGoToActiveMonth: () => void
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
}: Props) {
  const [editing, setEditing] = useState<Transaction | null>(null)
  const [description, setDescription] = useState('')
  const [amount, setAmount] = useState('')
  const [date, setDate] = useState(() => toDateInput(new Date()))
  const [category, setCategory] = useState('alimentacao')
  const [query, setQuery] = useState('')
  /* 1 = à vista */
  const [parcels, setParcels] = useState(1)
  const [method, setMethod] = useState<PaymentMethod>(lastMethod)
  /* Only with 'credito': '' = a card not registered in Ajustes (no fatura) */
  const [cardId, setCardId] = useState('')
  /* History filter: '' = all, 'none' = older records without a method */
  const [payFilter, setPayFilter] = useState('')
  const [importing, setImporting] = useState(false)
  const cards = data.settings.cards ?? []
  const card = method === 'credito' ? cards.find((c) => c.id === cardId) : undefined
  const descRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (isMonthOpen) descRef.current?.focus()
  }, [isMonthOpen])

  /* Leaving the month (or the record vanishing) drops the edit. */
  useEffect(() => {
    if (editing && !expenses.some((e) => e.id === editing.id)) setEditing(null)
  }, [expenses, editing])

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
  const today = todayISO()

  const resetForm = () => {
    setEditing(null)
    setDescription('')
    setAmount('')
    setDate(toDateInput(new Date()))
    setParcels(1)
  }

  const startEdit = (t: Transaction) => {
    setEditing(t)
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
    const label = categoryLabel(category)
    window.localStorage.setItem(METHOD_KEY, method)
    if (editing) {
      /* Moving a purchase to another card (or another day) can move it to another fatura. */
      const moved = card && (card.id !== editing.cardId || toISO(date) !== editing.createdAt)
      actions.updateTransaction({
        ...editing,
        type: label,
        description: description.trim(),
        amount: parsedAmount,
        createdAt: toISO(date),
        cardId: card?.id,
        method,
        ...(moved && !editing.installment ? { month: faturaMonth(card, date) } : {}),
        /* Off the card, a purchase parked in a future fatura comes back to the open month. */
        ...(!card && editing.cardId && !editing.installment && (editing.month ?? '') > activeMonth
          ? { month: activeMonth }
          : {}),
      })
    } else if (isSplit) {
      actions.addInstallments(
        { kind: 'expense', type: label, description: description.trim(), cardId: card?.id, method },
        parsedAmount,
        parcels,
        Number(date.slice(8, 10)),
        card ? targetMonth : undefined,
      )
    } else {
      actions.addTransaction({
        id: crypto.randomUUID(),
        kind: 'expense',
        type: label,
        description: description.trim(),
        amount: parsedAmount,
        createdAt: toISO(date),
        method,
        ...(card ? { cardId: card.id, month: targetMonth } : {}),
      })
    }
    resetForm()
    /* After the reset renders: focusing now would blur the amount field while it still holds the
       old value, and its tidy-on-blur would put that value back. */
    setTimeout(() => descRef.current?.focus())
  }

  const showForm = isMonthOpen || editing

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[340px_1fr] gap-4 max-w-[1120px] items-start animate-fade-up">
      <div className="flex flex-col gap-4">
      {showForm ? (
        <form
          onSubmit={(e) => {
            e.preventDefault()
            submit()
          }}
          onKeyDown={(e) => e.key === 'Escape' && editing && resetForm()}
          className="card p-5 sm:p-6 lg:sticky lg:top-0"
        >
          <div className="flex items-baseline justify-between mb-[18px]">
            <h3 className="card-title">{editing ? 'Editar despesa' : 'Adicionar despesa'}</h3>
            {editing && (
              <button
                type="button"
                onClick={resetForm}
                className="press text-[12.5px] font-semibold text-ink-muted hover:text-ink"
              >
                Cancelar
              </button>
            )}
          </div>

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
            <div className="flex-1 min-w-0">
              <label className="field-label" htmlFor="amount">
                {isSplit ? 'Valor total (R$)' : 'Valor (R$)'}
              </label>
              <MoneyInput id="amount" value={amount} onChange={setAmount} placeholder="0,00" />
            </div>
            <div className="flex-1 min-w-0">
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

          <label className="field-label mt-3.5">Forma de pagamento</label>
          <div role="radiogroup" aria-label="Forma de pagamento" className="flex flex-wrap gap-2">
            {PAYMENT_METHODS.map((m) => {
              const active = method === m.key
              return (
                <button
                  key={m.key}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => setMethod(m.key)}
                  className="press flex items-center gap-1.5 rounded-[9px] px-3 py-[7px] text-[12.5px] border"
                  style={{
                    borderColor: active ? m.color : 'rgb(var(--line-strong))',
                    background: active ? softOf(m.color) : 'rgb(var(--surface))',
                    color: active ? m.color : 'rgb(var(--ink-muted))',
                    fontWeight: active ? 600 : 500,
                  }}
                >
                  <span aria-hidden>{m.icon}</span>
                  {m.label}
                </button>
              )
            })}
          </div>

          {method === 'credito' && cards.length > 0 && (
            <div className="mt-3">
              <label className="field-label" htmlFor="pay-with">
                Qual cartão
              </label>
              <select
                id="pay-with"
                value={cardId}
                onChange={(e) => setCardId(e.target.value)}
                className="field cursor-pointer"
              >
                <option value="">Outro cartão (sem fatura)</option>
                {cards.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
              {landsLater && (
                <p className="text-[12px] text-ink-faint mt-1.5">
                  Entra na fatura de {formatMonthLabel(targetMonth)}, que vence dia {card?.dueDay}.
                </p>
              )}
            </div>
          )}
          {method === 'credito' && cards.length === 0 && (
            <p className="text-[12px] text-ink-faint mt-2">
              Cadastre o cartão em Ajustes para a compra cair na fatura certa e controlar o limite.
            </p>
          )}

          {!editing && (
            <div className="mt-3.5">
              <label className="field-label" htmlFor="parcels">
                Pagamento
              </label>
              <div className="flex items-center gap-2.5">
                <select
                  id="parcels"
                  value={parcels}
                  onChange={(e) => setParcels(Number(e.target.value))}
                  className="field cursor-pointer !w-auto"
                >
                  <option value={1}>À vista</option>
                  {Array.from({ length: 23 }, (_, i) => i + 2).map((n) => (
                    <option key={n} value={n}>
                      {n}x
                    </option>
                  ))}
                </select>
                {isSplit && parsedAmount > 0 && (
                  <span className="text-[12.5px] text-ink-muted tabular-nums">
                    {parcels}x de {formatCurrency(parsedAmount / parcels)} · uma por mês
                  </span>
                )}
              </div>
            </div>
          )}
          {editing?.installment && (
            <p className="text-[12px] text-ink-faint mt-3">
              Parcela {editing.installment.index} de {editing.installment.count}. A alteração vale só
              para esta parcela.
            </p>
          )}

          <label className="field-label mt-3.5">Categoria</label>
          <div className="flex flex-wrap gap-2">
            {activeCategories().map((c) => {
              const active = category === c.key
              return (
                <button
                  key={c.key}
                  type="button"
                  onClick={() => setCategory(c.key)}
                  aria-pressed={active}
                  className="press rounded-[9px] px-3 py-[7px] text-[12.5px] border"
                  style={{
                    borderColor: active ? c.color : 'rgb(var(--line-strong))',
                    background: active ? c.soft : 'rgb(var(--surface))',
                    color: active ? c.color : 'rgb(var(--ink-muted))',
                    fontWeight: active ? 600 : 500,
                  }}
                >
                  {c.label}
                </button>
              )
            })}
          </div>

          {limit > 0 && (
            <p
              className={`text-[12px] mt-2.5 tabular-nums ${
                afterThis > limit ? 'text-money-out font-semibold' : 'text-ink-faint'
              }`}
            >
              {afterThis > limit
                ? `Passa do orçamento em ${formatCurrencyShort(afterThis - limit)}`
                : `Restam ${formatCurrencyShort(limit - afterThis)} de ${formatCurrencyShort(limit)} nesta categoria`}
            </p>
          )}

          <button
            type="submit"
            disabled={!canSubmit}
            className="press w-full mt-5 bg-money-out hover:bg-money-out/90 text-white rounded-[11px] py-[13px]
                       text-sm font-semibold
                       disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-money-out"
          >
            {editing ? 'Salvar alteração' : isSplit ? `Parcelar em ${parcels}x` : 'Registrar despesa'}
          </button>
        </form>
      ) : (
        <div className="card p-5 sm:p-6 lg:sticky lg:top-0">
          <h3 className="card-title">Mês fechado</h3>
          <p className="text-[13.5px] text-ink-muted mt-1.5 capitalize">
            {formatMonthLabel(selectedMonth)} já foi fechado.
          </p>
          <p className="text-[13px] text-ink-faint mt-3">
            Novas despesas entram no mês aberto. Você ainda pode editar e remover lançamentos deste
            mês.
          </p>
          <button
            type="button"
            onClick={onGoToActiveMonth}
            className="press w-full mt-5 bg-night hover:bg-night-hover text-white rounded-[11px] py-[13px]
                       text-sm font-semibold capitalize"
          >
            Ir para {formatMonthLabel(activeMonth)}
          </button>
        </div>
      )}
      <FaturasCard data={data} actions={actions} />
      </div>

      {importing && (
        <ImportDialog data={data} actions={actions} onClose={() => setImporting(false)} />
      )}

      <div className="card px-5 sm:px-6 pt-2 pb-3">
        <div className="flex flex-wrap items-center justify-between gap-2 py-4 border-b border-line-soft">
          <h3 className="card-title">
            Histórico · {expenses.length} {expenses.length === 1 ? 'lançamento' : 'lançamentos'}
          </h3>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setImporting(true)}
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
    </div>
  )
}

const BILL_TONE = {
  paid: { text: 'paga', color: 'rgb(var(--in))', bg: 'rgb(var(--in-soft))' },
  overdue: { text: 'atrasada', color: 'rgb(var(--out))', bg: 'rgb(var(--out-soft))' },
  today: { text: 'vence hoje', color: 'rgb(var(--warn))', bg: 'color-mix(in srgb, rgb(var(--warn)) 16%, rgb(var(--surface)))' },
  soon: { text: '', color: 'rgb(var(--warn))', bg: 'color-mix(in srgb, rgb(var(--warn)) 16%, rgb(var(--surface)))' },
  later: { text: '', color: 'rgb(var(--ink-muted))', bg: 'rgb(var(--track))' },
} as const

/* A bill: shows when it's due and flips between "a pagar" and "paga" on tap. */
export function PaidToggle({
  t,
  today,
  onToggle,
}: {
  t: Transaction
  today: string
  onToggle: (id: string) => void
}) {
  const bill = billStatus(t, today)
  const tone = BILL_TONE[bill.status]
  const label = tone.text || `vence ${formatDateShort(`${t.dueDate}T12:00:00`)}`
  return (
    <button
      type="button"
      onClick={() => onToggle(t.id)}
      aria-pressed={!!t.paid}
      title={t.paid ? 'Marcar como não paga' : 'Marcar como paga'}
      className="press flex-none flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold whitespace-nowrap"
      style={{ color: tone.color, background: tone.bg }}
    >
      <span
        className="w-3.5 h-3.5 rounded-full border-[1.5px] flex items-center justify-center text-[9px] leading-none"
        style={{ borderColor: tone.color, background: t.paid ? tone.color : 'transparent', color: 'rgb(var(--surface))' }}
      >
        {t.paid ? '✓' : ''}
      </span>
      {label}
    </button>
  )
}
