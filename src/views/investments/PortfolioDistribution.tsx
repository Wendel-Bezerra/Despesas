import { Donut } from '../../components/Donut'
import { EmptyState } from '../../components/EmptyState'
import { investmentColor } from '../../utils/investments'
import { getTotalValue } from '../../utils/totals'
import { formatCurrencyShort, formatPercent } from '../../utils/format'
import type { Transaction } from '../../types'

interface Props {
  investments: Transaction[]
  /* Principal + rendimentos of the whole carteira */
  totalInvested: number
}

/* "Distribuição da carteira" — donut plus the share of each position. */
export function PortfolioDistribution({ investments, totalInvested }: Props) {
  return (
    <div className="card p-5 sm:p-6">
      <h3 className="card-title mb-1">Distribuição da carteira</h3>
      <p className="text-[12.5px] text-ink-faint mb-4">% investido em cada projeto</p>

      {investments.length === 0 ? (
        <EmptyState
          title="Carteira vazia"
          subtitle="Adicione um investimento para ver a distribuição."
        />
      ) : (
        <>
          <div className="mx-auto w-fit">
            <Donut
              slices={investments.map((i) => ({
                value: getTotalValue(i),
                color: investmentColor(i.type),
              }))}
              size={190}
              inset={28}
              caption="Saldo investido"
              value={formatCurrencyShort(totalInvested)}
              valueColor='rgb(var(--invest))'
            />
          </div>

          <div className="flex flex-col gap-2.5 mt-[22px]">
            {investments.map((i) => (
              <div key={i.id} className="flex items-center gap-2.5">
                <span
                  className="w-2.5 h-2.5 rounded-[3px] flex-none"
                  style={{ background: investmentColor(i.type) }}
                />
                <span className="flex-1 text-[13.5px] truncate">{i.description || i.type}</span>
                <span className="text-[13px] text-ink-muted">
                  {formatPercent(totalInvested > 0 ? (getTotalValue(i) / totalInvested) * 100 : 0)}
                </span>
                <span className="text-[13.5px] font-semibold min-w-[82px] text-right">
                  {formatCurrencyShort(getTotalValue(i))}
                </span>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  )
}
