import { useMemo } from 'react'
import { Donut } from '../components/Donut'
import { StatCard } from '../components/StatCard'
import { EmptyState } from '../components/EmptyState'
import { BudgetCard } from '../components/BudgetCard'
import { CompareCard } from '../components/CompareCard'
import { PaidToggle } from './ExpensesView'
import type { Actions } from '../data/actions'
import { categoryBreakdown } from '../utils/breakdown'
import {
  billsFor,
  budgetLines,
  commitmentsAhead,
  goalProgress,
  todayISO,
  type MonthSummary,
} from '../utils/finance'
import { categoryForType, softOf } from '../utils/categories'
import { budgetAlerts, compareMonths } from '../utils/compare'
import { nextYield } from '../utils/investments'
import { faturasFor } from '../utils/cards'
import { formatMonthLabel, type MonthKey } from '../utils/months'
import { sumTotalValue, getTotalValue } from '../utils/totals'
import { formatCurrencyShort, formatDateShort, formatPercent } from '../utils/format'
import type { AppData, View } from '../types'

interface Props {
  data: AppData
  selectedMonth: MonthKey
  summary: MonthSummary
  isMonthOpen: boolean
  actions: Actions
  onNavigate: (view: View) => void
}

/* 'Lazer, Saúde e Outros'. Past three names the line wraps too much on a phone. */
const listNames = (names: string[]) =>
  names.length > 3
    ? `${names.length} categorias`
    : names.length > 1
      ? `${names.slice(0, -1).join(', ')} e ${names[names.length - 1]}`
      : names[0]

export function DashboardView({
  data,
  selectedMonth,
  summary,
  isMonthOpen,
  actions,
  onNavigate,
}: Props) {
  const {
    expenses,
    investmentsToDate: investments,
    investedThisMonth,
    income,
    extras,
    withdrawn,
    balance,
    savingsRate,
  } = summary
  const budgets = data.settings.budgets
  const totalExpenses = useMemo(() => sumTotalValue(expenses), [expenses])
  /* Principal + rendimentos − resgates. */
  const totalInvested = useMemo(() => sumTotalValue(investments), [investments])
  const projected = useMemo(
    () => investments.reduce((s, i) => s + nextYield(i, data.settings.activeMonth, data.settings.cdiAnnual), 0),
    [investments, data.settings.activeMonth, data.settings.cdiAnnual],
  )
  const legend = useMemo(() => categoryBreakdown(expenses), [expenses])

  const recent = useMemo(
    () => [...expenses].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 6),
    [expenses],
  )

  const budget = useMemo(() => budgetLines(expenses, budgets), [expenses, budgets])
  /* A closed month can't be fixed anymore, so the warning only shows while it is still open. */
  const alerts = useMemo(
    () => (isMonthOpen ? budgetAlerts(budget).filter((a) => a.level !== 'ok') : []),
    [budget, isMonthOpen],
  )
  const overNames = alerts.filter((a) => a.level === 'over').map((a) => a.label)
  const warnNames = alerts.filter((a) => a.level === 'warn').map((a) => a.label)
  const alertColor = overNames.length > 0 ? 'rgb(var(--out))' : 'rgb(var(--warn))'
  const alertText = [
    overNames.length > 0
      ? `${listNames(overNames)} ${overNames.length === 1 ? 'estourou' : 'estouraram'} o orçamento`
      : '',
    warnNames.length > 0
      ? `${listNames(warnNames)} ${warnNames.length === 1 ? 'está' : 'estão'} quase no limite`
      : '',
  ]
    .filter(Boolean)
    .join(' · ')

  const comparison = useMemo(() => compareMonths(data, selectedMonth), [data, selectedMonth])

  const expenseShare = income > 0 ? (totalExpenses / income) * 100 : 0

  const today = todayISO()
  const bills = useMemo(() => billsFor(expenses, today), [expenses, today])
  const unpaid = bills.filter((b) => b.status !== 'paid')
  /* Card faturas are bills too: one line per card, paid as a whole. */
  const faturas = useMemo(() => faturasFor(data, selectedMonth), [data, selectedMonth])
  const unpaidFaturas = faturas.filter((f) => !f.paid)
  const unpaidTotal =
    unpaid.reduce((s, b) => s + b.tx.amount, 0) + unpaidFaturas.reduce((s, f) => s + f.total, 0)
  const anyOverdue =
    unpaid.some((b) => b.status === 'overdue') || unpaidFaturas.some((f) => f.dueDate < today)
  const hasBills = bills.length > 0 || faturas.length > 0

  const goals = useMemo(() => data.goals.map((g) => goalProgress(g, data)), [data])

  /* Only the open month looks ahead — a closed month's "next months" already happened. */
  const ahead = useMemo(() => (isMonthOpen ? commitmentsAhead(data, 3) : []), [data, isMonthOpen])
  const hasAhead = ahead.some((c) => c.total > 0)

  const positive = balance >= 0

  return (
    <div className="flex flex-col gap-4 sm:gap-[22px] max-w-[1120px] stagger">
      {alerts.length > 0 && (
        <div
          role="status"
          className="flex items-start gap-2.5 rounded-xl px-4 py-3 text-[13px] font-medium leading-snug"
          style={{ background: softOf(alertColor), color: alertColor }}
        >
          <span aria-hidden="true">⚠</span>
          <span className="min-w-0">{alertText}</span>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard
          label="Saldo livre"
          value={formatCurrencyShort(balance)}
          amount={balance}
          /* Spells out the math: renda − gastos − investido = o que sobrou. */
          sub={`${formatCurrencyShort(income + withdrawn)} − ${formatCurrencyShort(totalExpenses)} gastos − ${formatCurrencyShort(investedThisMonth)} investido`}
          valueColor={positive ? 'rgb(var(--in))' : 'rgb(var(--out))'}
          /* Taxa de poupança: a parte da renda que não virou gasto. */
          tag={
            savingsRate === null
              ? positive
                ? 'positivo'
                : 'negativo'
              : `poupou ${formatPercent(Math.max(0, savingsRate))}`
          }
          tagColor={positive ? 'rgb(var(--in))' : 'rgb(var(--out))'}
          tagBg={positive ? 'rgb(var(--in-soft))' : 'rgb(var(--out-soft))'}
        />
        <StatCard
          label="Renda"
          value={formatCurrencyShort(income)}
          amount={income}
          sub={
            income === 0
              ? 'defina em Ajustes'
              : extras > 0
                ? `inclui ${formatCurrencyShort(extras)} de extras`
                : withdrawn > 0
                  ? `+ ${formatCurrencyShort(withdrawn)} de resgates`
                  : 'entrada do mês'
          }
          tag={extras > 0 ? '+ extras' : 'fixo'}
          tagColor='rgb(var(--ink-muted))'
          tagBg='rgb(var(--track))'
        />
        <StatCard
          label="Despesas"
          value={formatCurrencyShort(totalExpenses)}
          amount={totalExpenses}
          sub={`${expenses.length} ${expenses.length === 1 ? 'lançamento' : 'lançamentos'}`}
          valueColor='rgb(var(--out))'
          tag={income > 0 ? `${formatPercent(expenseShare)} da renda` : undefined}
          tagColor='rgb(var(--out))'
          tagBg='rgb(var(--out-soft))'
        />
        <StatCard
          label="Saldo investido"
          value={formatCurrencyShort(totalInvested)}
          amount={totalInvested}
          sub={
            projected > 0
              ? `rende ${formatCurrencyShort(projected)}/mês`
              : `${investments.length} ${investments.length === 1 ? 'projeto' : 'projetos'}`
          }
          valueColor='rgb(var(--invest))'
          /* The accumulated balance; the tag calls out what this month added to it. */
          tag={investedThisMonth > 0 ? `+${formatCurrencyShort(investedThisMonth)}` : 'acumulado'}
          tagColor='rgb(var(--invest))'
          tagBg='rgb(var(--invest-soft))'
        />
      </div>

      {budget.length > 0 && <BudgetCard lines={budget} />}

      {comparison.hasPrevious && <CompareCard comparison={comparison} />}

      {(hasBills || goals.length > 0) && (
        <div
          className={`grid grid-cols-1 gap-4 ${
            hasBills && goals.length > 0 ? 'lg:grid-cols-2' : ''
          }`}
        >
          {hasBills && (
            <div className="card p-5 sm:p-6">
              <div className="flex items-baseline justify-between mb-3">
                <h3 className="card-title">Contas do mês</h3>
                <span
                  className={`text-[12.5px] tabular-nums ${
                    anyOverdue ? 'text-money-out font-semibold' : 'text-ink-faint'
                  }`}
                >
                  {unpaidTotal === 0 ? 'tudo pago ✓' : `${formatCurrencyShort(unpaidTotal)} a pagar`}
                </span>
              </div>
              <div className="flex flex-col">
                {faturas.map((f) => (
                  <div
                    key={f.card.id}
                    className="flex items-center gap-3 py-2 border-b border-line-soft last:border-0"
                  >
                    <span className="w-2 h-5 rounded-full flex-none" style={{ background: f.card.color }} />
                    <span
                      className={`flex-1 min-w-0 text-[13.5px] truncate ${
                        f.paid ? 'text-ink-faint line-through' : ''
                      }`}
                    >
                      Fatura {f.card.name}
                      <span className="text-ink-faint">
                        {' '}
                        · {f.items.length} {f.items.length === 1 ? 'compra' : 'compras'}
                      </span>
                    </span>
                    <span className="text-[13px] font-semibold tabular-nums">
                      {formatCurrencyShort(f.total)}
                    </span>
                    <PaidToggle
                      t={{ id: f.card.id, kind: 'expense', type: '', amount: f.total, createdAt: '', dueDate: f.dueDate, paid: f.paid }}
                      today={today}
                      onToggle={() => actions.toggleFaturaPaid(f.card.id, f.month)}
                    />
                  </div>
                ))}
                {bills.slice(0, 6).map(({ tx }) => (
                  <div
                    key={tx.id}
                    className="flex items-center gap-3 py-2 border-b border-line-soft last:border-0"
                  >
                    <span
                      className={`flex-1 min-w-0 text-[13.5px] truncate ${
                        tx.paid ? 'text-ink-faint line-through' : ''
                      }`}
                    >
                      {tx.description || tx.type}
                    </span>
                    <span className="text-[13px] font-semibold tabular-nums">
                      {formatCurrencyShort(tx.amount)}
                    </span>
                    <PaidToggle t={tx} today={today} onToggle={actions.togglePaid} />
                  </div>
                ))}
              </div>
            </div>
          )}

          {goals.length > 0 && (
            <div className="card p-5 sm:p-6">
              <div className="flex items-baseline justify-between mb-3.5">
                <h3 className="card-title">Metas</h3>
                <button
                  type="button"
                  onClick={() => onNavigate('metas')}
                  className="press text-money-invest hover:text-money-invest/80 text-[12.5px] font-semibold"
                >
                  Ver metas
                </button>
              </div>
              <div className="flex flex-col gap-3.5">
                {goals.slice(0, 4).map((p) => (
                  <div key={p.goal.id}>
                    <div className="flex justify-between gap-3 text-[13px] mb-1.5 tabular-nums">
                      <span className="font-medium truncate">{p.goal.name}</span>
                      <span className="text-ink-muted whitespace-nowrap">
                        {formatCurrencyShort(p.saved)} de {formatCurrencyShort(p.target)}
                      </span>
                    </div>
                    <div className="h-2 bg-track rounded-md overflow-hidden">
                      <div
                        className="bar-grow h-full w-full rounded-md origin-left transition-transform duration-300"
                        style={{
                          transform: `scaleX(${p.ratio})`,
                          background: p.done ? 'rgb(var(--in))' : 'rgb(var(--invest))',
                          transitionTimingFunction: 'var(--ease-out)',
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-[1.15fr_1fr] gap-4">
        <div className="card p-5 sm:p-6">
          <div className="flex items-baseline justify-between mb-1.5">
            <h3 className="card-title">Para onde vai o dinheiro</h3>
            <span className="text-[12.5px] text-ink-faint">este mês</span>
          </div>

          {legend.length === 0 ? (
            <EmptyState
              title="Nenhuma despesa neste mês"
              subtitle="Registre um gasto para ver a distribuição."
            />
          ) : (
            <div className="flex flex-col sm:flex-row items-center gap-6 sm:gap-7 mt-3.5">
              <Donut
                slices={legend.map((c) => ({ value: c.amount, color: c.color }))}
                size={172}
                inset={26}
                caption="Gasto total"
                value={formatCurrencyShort(totalExpenses)}
                valueColor='rgb(var(--out))'
              />
              <div className="w-full sm:flex-1 flex flex-col gap-[11px]">
                {legend.map((c) => (
                  <div key={c.key} className="flex items-center gap-2.5">
                    <span
                      className="w-2.5 h-2.5 rounded-[3px] flex-none"
                      style={{ background: c.color }}
                    />
                    <span className="flex-1 text-[13.5px]">{c.label}</span>
                    <span className="text-[13px] text-ink-muted">{formatPercent(c.pct)}</span>
                    <span className="text-[13.5px] font-semibold min-w-[78px] text-right">
                      {formatCurrencyShort(c.amount)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="card p-5 sm:p-6 flex flex-col">
          <div className="flex items-baseline justify-between mb-3.5">
            <h3 className="card-title">Movimentações recentes</h3>
            <button
              type="button"
              onClick={() => onNavigate('despesas')}
              className="press text-money-invest hover:text-money-invest/80 text-[12.5px] font-semibold"
            >
              Ver tudo
            </button>
          </div>

          {recent.length === 0 ? (
            <EmptyState title="Nada por aqui ainda" subtitle="Suas últimas despesas aparecem aqui." />
          ) : (
            <div className="flex flex-col stagger-rows">
              {recent.map((t) => {
                const cat = categoryForType(t.type)
                return (
                  <div
                    key={t.id}
                    className="flex items-center gap-3 py-2.5 border-b border-line-soft last:border-0"
                  >
                    <span
                      className="w-[34px] h-[34px] rounded-[10px] flex-none flex items-center
                                 justify-center text-[15px]"
                      style={{ background: cat.soft, color: cat.color }}
                    >
                      {cat.icon}
                    </span>
                    <div className="flex-1 min-w-0">
                      <div className="text-[13.5px] font-medium truncate">
                        {t.description || cat.label}
                      </div>
                      <div className="text-[11.5px] text-ink-faint">
                        {cat.label} · {formatDateShort(t.createdAt)}
                        {t.installment ? ` · ${t.installment.index}/${t.installment.count}` : ''}
                      </div>
                    </div>
                    <span className="font-display font-semibold text-[13.5px] text-money-out">
                      −{formatCurrencyShort(getTotalValue(t))}
                    </span>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </div>

      {hasAhead && (
        <div className="card p-5 sm:p-6">
          <div className="flex items-baseline justify-between mb-1">
            <h3 className="card-title">Próximos meses</h3>
            <span className="text-[12.5px] text-ink-faint">já comprometido</span>
          </div>
          <p className="text-[12.5px] text-ink-faint mb-4">
            Parcelas lançadas e despesas fixas que entram quando cada mês abrir.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {ahead.map((c) => {
              const share = c.income > 0 ? (c.total / c.income) * 100 : 0
              return (
                <div key={c.month} className="rounded-xl bg-subtle px-4 py-3.5">
                  <div className="text-[12.5px] text-ink-muted capitalize">
                    {formatMonthLabel(c.month)}
                  </div>
                  <div className="font-display font-semibold text-[19px] mt-1 tabular-nums text-money-out">
                    {formatCurrencyShort(c.total)}
                  </div>
                  <div className="text-[11.5px] text-ink-faint mt-1 tabular-nums">
                    {c.installments > 0 ? `${formatCurrencyShort(c.installments)} parcelas · ` : ''}
                    {c.cards > 0 ? `${formatCurrencyShort(c.cards)} no cartão · ` : ''}
                    {formatCurrencyShort(c.fixed)} fixas
                    {c.income > 0 ? ` · ${formatPercent(share)} da renda` : ''}
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}
