import { useMemo } from 'react'
import { Donut } from '../components/Donut'
import { StatCard } from '../components/StatCard'
import { EmptyState } from '../components/EmptyState'
import { BudgetCard } from '../components/BudgetCard'
import { categoryBreakdown } from '../utils/breakdown'
import { budgetLines, type MonthSummary } from '../utils/finance'
import { categoryForType } from '../utils/categories'
import { monthlyReturn } from '../utils/investments'
import { sumTotalValue, getTotalValue } from '../utils/totals'
import {
  formatCurrencyShort,
  formatDateShort,
  formatPercent,
} from '../utils/format'
import type { View } from '../types'

interface Props {
  summary: MonthSummary
  budgets: Record<string, number>
  onNavigate: (view: View) => void
}

export function DashboardView({ summary, budgets, onNavigate }: Props) {
  const { expenses, investmentsToDate: investments, investedThisMonth, income, extras, balance } = summary
  const totalExpenses = useMemo(() => sumTotalValue(expenses), [expenses])
  /* Principal + rendimentos recebidos. */
  const totalInvested = useMemo(() => sumTotalValue(investments), [investments])
  const projected = useMemo(
    () => investments.reduce((s, i) => s + monthlyReturn(i.amount, i.rate), 0),
    [investments],
  )
  const legend = useMemo(() => categoryBreakdown(expenses), [expenses])

  const recent = useMemo(
    () =>
      [...expenses]
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        .slice(0, 6),
    [expenses],
  )

  const budget = useMemo(() => budgetLines(expenses, budgets), [expenses, budgets])
  const expenseShare = income > 0 ? (totalExpenses / income) * 100 : 0

  return (
    <div className="flex flex-col gap-4 sm:gap-[22px] max-w-[1120px] animate-fade-up">
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard
          label="Saldo livre"
          value={formatCurrencyShort(balance)}
          /* Spells out the math: renda − gastos − investido = o que sobrou. */
          sub={`${formatCurrencyShort(income)} − ${formatCurrencyShort(totalExpenses)} gastos − ${formatCurrencyShort(investedThisMonth)} investido`}
          valueColor={balance >= 0 ? '#1f9d5f' : '#e0554c'}
          tag={balance >= 0 ? 'positivo' : 'negativo'}
          tagColor={balance >= 0 ? '#1f9d5f' : '#e0554c'}
          tagBg={balance >= 0 ? '#e7f5ee' : '#fceceb'}
        />
        <StatCard
          label="Renda"
          value={formatCurrencyShort(income)}
          sub={
            income === 0
              ? 'defina em Ajustes'
              : extras > 0
                ? `inclui ${formatCurrencyShort(extras)} de extras`
                : 'entrada do mês'
          }
          tag={extras > 0 ? '+ extras' : 'fixo'}
          tagColor="#7c818b"
          tagBg="#f1f1ef"
        />
        <StatCard
          label="Despesas"
          value={formatCurrencyShort(totalExpenses)}
          sub={`${expenses.length} ${expenses.length === 1 ? 'lançamento' : 'lançamentos'}`}
          valueColor="#e0554c"
          tag={income > 0 ? `${formatPercent(expenseShare)} da renda` : undefined}
          tagColor="#e0554c"
          tagBg="#fceceb"
        />
        <StatCard
          label="Saldo investido"
          value={formatCurrencyShort(totalInvested)}
          sub={
            projected > 0
              ? `rende ${formatCurrencyShort(projected)}/mês`
              : `${investments.length} ${investments.length === 1 ? 'projeto' : 'projetos'}`
          }
          valueColor="#4f7ce6"
          /* The accumulated balance; the tag calls out what this month added to it. */
          tag={investedThisMonth > 0 ? `+${formatCurrencyShort(investedThisMonth)}` : 'acumulado'}
          tagColor="#4f7ce6"
          tagBg="#eaf0fc"
        />
      </div>

      {budget.length > 0 && <BudgetCard lines={budget} />}

      <div className="grid grid-cols-1 lg:grid-cols-[1.15fr_1fr] gap-4">
        <div className="card p-5 sm:p-6">
          <div className="flex items-baseline justify-between mb-1.5">
            <h3 className="card-title">Para onde vai o dinheiro</h3>
            <span className="text-[12.5px] text-[#8a8f99]">este mês</span>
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
                valueColor="#e0554c"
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
              className="press text-money-invest hover:text-[#3f6fd6] text-[12.5px] font-semibold"
            >
              Ver tudo
            </button>
          </div>

          {recent.length === 0 ? (
            <EmptyState title="Nada por aqui ainda" subtitle="Suas últimas despesas aparecem aqui." />
          ) : (
            <div className="flex flex-col">
              {recent.map((t) => {
                const cat = categoryForType(t.type)
                return (
                  <div
                    key={t.id}
                    className="flex items-center gap-3 py-2.5 border-b border-[#f1f0ea] last:border-0"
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
    </div>
  )
}
