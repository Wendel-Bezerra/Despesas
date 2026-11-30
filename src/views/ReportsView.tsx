import { useMemo } from 'react'
import { EmptyState } from '../components/EmptyState'
import { ExportButton } from '../components/ExportButton'
import { categoryBreakdown } from '../utils/breakdown'
import { formatCurrencyShort, formatPercent } from '../utils/format'
import { formatMonthShort, getTransactionMonth, monthWindow, type MonthKey } from '../utils/months'
import { getTotalValue } from '../utils/totals'
import type { MonthSummary } from '../utils/finance'
import type { Transaction } from '../types'

const TREND_MONTHS = 6

interface Props {
  summary: MonthSummary
  allExpenses: Transaction[]
  selectedMonth: MonthKey
}

export function ReportsView({ summary, allExpenses, selectedMonth }: Props) {
  const {
    expenses: expensesForMonth,
    totalExpenses,
    investedThisMonth,
    investedToDate,
    income,
    extras,
    balance,
  } = summary
  const legend = useMemo(() => categoryBreakdown(expensesForMonth), [expensesForMonth])

  /* Real totals per month, oldest first — no synthetic history. */
  const trend = useMemo(() => {
    const totals = new Map<MonthKey, number>()
    for (const e of allExpenses) {
      const key = getTransactionMonth(e)
      totals.set(key, (totals.get(key) ?? 0) + getTotalValue(e))
    }

    const window = monthWindow(selectedMonth, TREND_MONTHS)
    const values = window.map((key) => totals.get(key) ?? 0)
    const max = Math.max(1, ...values)

    return window.map((key, i) => ({
      key,
      label: formatMonthShort(key),
      value: values[i],
      /* Keep a sliver visible for empty months so the axis reads as a baseline. */
      height: values[i] > 0 ? Math.max(4, (values[i] / max) * 100) : 2,
      isCurrent: key === selectedMonth,
    }))
  }, [allExpenses, selectedMonth])

  const hasTrendData = trend.some((m) => m.value > 0)

  return (
    <div className="flex flex-col gap-4 max-w-[1120px] animate-fade-up">
      {/* Renda − gastos − investido = sobrou. */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-money-in-soft border border-money-in-line rounded-2xl px-[21px] py-5">
          <div className="text-[12.5px] text-[#3b7a5a] font-medium">Entrou</div>
          <div className="stat-value text-[26px] text-money-in mt-2.5">
            {formatCurrencyShort(income)}
          </div>
          <div className="text-xs text-[#3b7a5a]/70 mt-[5px]">
            {extras > 0 ? `salário + ${formatCurrencyShort(extras)} de extras` : 'salário do mês'}
          </div>
        </div>
        <div className="bg-money-out-soft border border-money-out-line rounded-2xl px-[21px] py-5">
          <div className="text-[12.5px] text-[#a8483f] font-medium">Saiu</div>
          <div className="stat-value text-[26px] text-money-out mt-2.5">
            {formatCurrencyShort(totalExpenses)}
          </div>
          <div className="text-xs text-[#a8483f]/70 mt-[5px]">gastos do mês</div>
        </div>
        <div className="bg-money-invest-soft border border-money-invest-line rounded-2xl px-[21px] py-5">
          <div className="text-[12.5px] text-[#3a5aa8] font-medium">Investido</div>
          <div className="stat-value text-[26px] text-money-invest mt-2.5">
            {formatCurrencyShort(investedThisMonth)}
          </div>
          <div className="text-xs text-[#3a5aa8]/70 mt-[5px]">
            saldo acumulado {formatCurrencyShort(investedToDate)}
          </div>
        </div>
        <div className="card px-[21px] py-5">
          <div className="text-[12.5px] text-ink-muted font-medium">Sobrou</div>
          <div
            className="stat-value text-[26px] mt-2.5"
            style={{ color: balance >= 0 ? '#1f9d5f' : '#e0554c' }}
          >
            {formatCurrencyShort(balance)}
          </div>
          <div className="text-xs text-ink-faint mt-[5px]">depois de gastos e aportes</div>
        </div>
      </div>

      <div className="card p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
          <h3 className="card-title">Gastos por categoria</h3>
          <ExportButton items={expensesForMonth} filenamePrefix={`relatorio-${selectedMonth}`} />
        </div>

        {legend.length === 0 ? (
          <EmptyState
            title="Sem gastos neste mês"
            subtitle="As categorias aparecem aqui quando houver lançamentos."
          />
        ) : (
          <div className="flex flex-col gap-4">
            {legend.map((c) => (
              <div key={c.key}>
                <div className="flex justify-between text-[13px] mb-1.5">
                  <span className="font-medium">{c.label}</span>
                  <span className="text-ink-muted">
                    {formatCurrencyShort(c.amount)} · {formatPercent(c.pct)}
                  </span>
                </div>
                <div className="h-3 bg-[#f2f1ec] rounded-md overflow-hidden">
                  <div
                    className="h-full rounded-md transition-[width] duration-500 ease-out"
                    style={{ width: `${c.barPct}%`, background: c.color }}
                  />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="card p-5 sm:p-6">
        <div className="flex items-baseline justify-between mb-1.5">
          <h3 className="card-title">Evolução dos gastos</h3>
          <span className="text-[12.5px] text-[#8a8f99]">últimos {TREND_MONTHS} meses</span>
        </div>

        {!hasTrendData ? (
          <EmptyState
            title="Ainda não há histórico"
            subtitle="A evolução aparece conforme você registra despesas ao longo dos meses."
          />
        ) : (
          <div className="flex items-end gap-1.5 sm:gap-4 h-[180px] pt-5">
            {trend.map((m) => (
              <div
                key={m.key}
                className="flex-1 min-w-0 flex flex-col items-center gap-2 h-full justify-end"
              >
                <span className="text-[10px] sm:text-[11.5px] text-ink-muted font-semibold whitespace-nowrap">
                  {m.value > 0 ? formatCurrencyShort(m.value) : '—'}
                </span>
                <div
                  className="w-full max-w-[46px] rounded-t-lg rounded-b-[3px] transition-[height] duration-500 ease-out"
                  style={{
                    height: `${m.height}%`,
                    background: m.isCurrent ? '#e0554c' : '#f0c9c6',
                  }}
                />
                <span className="text-xs text-ink-faint">{m.label}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
