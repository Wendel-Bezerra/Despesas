import { useMemo } from 'react'
import { StatCard } from '../components/StatCard'
import { PatrimonyChart } from '../components/PatrimonyChart'
import { Simulator } from '../components/Simulator'
import type { Actions } from '../data/actions'
import { nextYield } from '../utils/investments'
import { patrimonyHistory } from '../utils/projection'
import { getWithdrawnTotal, getYieldTotal, sumTotalValue } from '../utils/totals'
import { formatMonthLabel, formatMonthShort, type MonthKey } from '../utils/months'
import { formatCurrency, formatCurrencyShort } from '../utils/format'
import type { Goal, Transaction } from '../types'
import { CdiCard } from './investments/CdiCard'
import { InvestmentForm } from './investments/InvestmentForm'
import { PortfolioDistribution } from './investments/PortfolioDistribution'
import { PortfolioList } from './investments/PortfolioList'
import { useInvestmentForm } from './investments/useInvestmentForm'

interface Props {
  /* Everything applied up to and including the selected month — the carteira carries over. */
  investments: Transaction[]
  investedThisMonth: number
  goals: Goal[]
  selectedMonth: MonthKey
  activeMonth: MonthKey
  isMonthOpen: boolean
  /* settings.cdiAnnual — CDI in % per year, typed by the user */
  cdiAnnual?: number
  actions: Actions
  onGoToActiveMonth: () => void
}

export function InvestmentsView({
  investments,
  investedThisMonth,
  goals,
  selectedMonth,
  activeMonth,
  isMonthOpen,
  cdiAnnual,
  actions,
  onGoToActiveMonth,
}: Props) {
  const form = useInvestmentForm({ investments, activeMonth, cdiAnnual, actions })

  /* Principal + rendimentos recebidos — o que a carteira vale hoje. */
  const totalInvested = useMemo(() => sumTotalValue(investments), [investments])
  /* `investments` stops at the selected month, so the chart does too. */
  const history = useMemo(
    () => patrimonyHistory(investments, selectedMonth),
    [investments, selectedMonth],
  )
  const projected = useMemo(
    () => investments.reduce((s, i) => s + nextYield(i, activeMonth, cdiAnnual), 0),
    [investments, activeMonth, cdiAnnual],
  )
  const realised = useMemo(
    () => investments.reduce((s, i) => s + getYieldTotal(i), 0),
    [investments],
  )
  const withdrawnTotal = useMemo(
    () => investments.reduce((s, i) => s + getWithdrawnTotal(i), 0),
    [investments],
  )

  return (
    <div className="flex flex-col gap-4 sm:gap-[22px] max-w-[1120px] stagger">
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard
          label="Saldo investido"
          value={formatCurrencyShort(totalInvested)}
          amount={totalInvested}
          sub={`aplicado + rendimentos, até ${formatMonthLabel(selectedMonth)}`}
          valueColor='rgb(var(--invest))'
          tag="acumulado"
          tagColor='rgb(var(--invest))'
          tagBg='rgb(var(--invest-soft))'
        />
        <StatCard
          label={`Aplicado em ${formatMonthShort(selectedMonth)}`}
          value={formatCurrencyShort(investedThisMonth)}
          amount={investedThisMonth}
          sub="descontado do salário do mês"
          valueColor='rgb(var(--ink))'
        />
        <StatCard
          label="Rende na virada do mês"
          value={formatCurrency(projected)}
          amount={projected}
          format={formatCurrency}
          sub={`entra sozinho ao fechar ${formatMonthShort(activeMonth)}`}
          valueColor='rgb(var(--in))'
        />
        <StatCard
          label="Rendimentos recebidos"
          value={formatCurrency(realised)}
          amount={realised}
          format={formatCurrency}
          sub={
            withdrawnTotal > 0
              ? `somados ao saldo · ${formatCurrencyShort(withdrawnTotal)} resgatados`
              : 'creditados ao fechar cada mês'
          }
          valueColor='rgb(var(--ink))'
        />
      </div>

      <PatrimonyChart history={history} />

      <div className="grid grid-cols-1 lg:grid-cols-[1fr_1.2fr] gap-4 items-start">
        <PortfolioDistribution investments={investments} totalInvested={totalInvested} />

        <div className="flex flex-col gap-4">
          {/* Outside the form on purpose: reachable even when the selected month is closed. */}
          <CdiCard investments={investments} cdiAnnual={cdiAnnual} actions={actions} />

          {!isMonthOpen && !form.editing ? (
            <div className="card p-5 sm:p-6">
              <h3 className="card-title">Mês fechado</h3>
              <p className="text-[13.5px] text-ink-muted mt-1.5 capitalize">
                {formatMonthLabel(selectedMonth)} já foi fechado.
              </p>
              <p className="text-[13px] text-ink-faint mt-3">
                Novos aportes saem do salário do mês aberto. Você ainda pode consultar a carteira
                acumulada até aqui.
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
          ) : (
            <InvestmentForm
              form={form}
              goals={goals}
              activeMonth={activeMonth}
              cdiAnnual={cdiAnnual}
            />
          )}

          <PortfolioList
            investments={investments}
            goals={goals}
            activeMonth={activeMonth}
            isMonthOpen={isMonthOpen}
            cdiAnnual={cdiAnnual}
            actions={actions}
            onEdit={form.startEdit}
          />
        </div>
      </div>

      <Simulator
        currentTotal={totalInvested}
        defaultMonthly={investedThisMonth}
        investments={investments}
        goals={goals}
        activeMonth={activeMonth}
      />
    </div>
  )
}
