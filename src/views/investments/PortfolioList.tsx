import { useMemo } from 'react'
import { EmptyState } from '../../components/EmptyState'
import { ExportButton } from '../../components/ExportButton'
import { InvestmentRow } from '../../components/InvestmentRow'
import type { Actions } from '../../data/actions'
import type { MonthKey } from '../../utils/months'
import type { Goal, Transaction } from '../../types'

interface Props {
  investments: Transaction[]
  goals: Goal[]
  activeMonth: MonthKey
  isMonthOpen: boolean
  cdiAnnual?: number
  actions: Actions
  onEdit: (t: Transaction) => void
}

/* "Carteira acumulada" — every position, with its quick actions. */
export function PortfolioList({
  investments,
  goals,
  activeMonth,
  isMonthOpen,
  cdiAnnual,
  actions,
  onEdit,
}: Props) {
  const goalNames = useMemo(() => new Map(goals.map((g) => [g.id, g.name])), [goals])

  return (
    <div className="card px-5 sm:px-6 pt-2 pb-3">
      <div className="flex flex-wrap items-center justify-between gap-2 py-4 border-b border-line-soft">
        <h3 className="card-title">Carteira acumulada</h3>
        <ExportButton items={investments} filenamePrefix="investimentos" />
      </div>

      {investments.length === 0 ? (
        <EmptyState
          title="Nenhum investimento registrado"
          subtitle={
            isMonthOpen
              ? 'Use o formulário acima para adicionar o primeiro.'
              : 'Nada aplicado até este mês.'
          }
        />
      ) : (
        /* Own wrapper so the card header is not counted in the stagger. */
        <div className="stagger-rows">
          {investments.map((i) => (
            <InvestmentRow
              key={i.id}
              item={i}
              month={activeMonth}
              cdiAnnual={cdiAnnual}
              goalName={i.goalId ? goalNames.get(i.goalId) : undefined}
              actions={actions}
              onEdit={onEdit}
            />
          ))}
        </div>
      )}
    </div>
  )
}
