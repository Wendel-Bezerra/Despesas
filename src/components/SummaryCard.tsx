import { formatCurrency } from '../utils/format'

interface Props {
  total: number
  count: number
  totalLabel: string
  countLabel: (n: number) => string
  yieldsTotal?: number
}

const YIELD_COLOR = '#A8C09A'

export function SummaryCard({ total, count, totalLabel, countLabel, yieldsTotal }: Props) {
  const showYields = typeof yieldsTotal === 'number' && yieldsTotal !== 0

  return (
    <section className="card p-6 sm:p-8 mb-8 shadow-glow">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-widest text-amber/60 mb-2">
            {totalLabel}
          </p>
          <p className="text-4xl sm:text-5xl font-bold text-amber tracking-tight tabular-nums">
            {formatCurrency(total)}
          </p>
          {showYields && (
            <p
              className="mt-2 text-sm font-medium tabular-nums flex items-center gap-1"
              style={{ color: YIELD_COLOR }}
            >
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none"
                   stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"
                   className="w-3.5 h-3.5">
                <path d="M7 17L17 7M17 7H8M17 7v9" />
              </svg>
              {formatCurrency(yieldsTotal!)} em rendimentos
            </p>
          )}
        </div>
        <div className="flex items-center gap-2 text-amber/70">
          <span className="w-2 h-2 rounded-full bg-amber animate-pulse" />
          <p className="text-sm">{countLabel(count)}</p>
        </div>
      </div>
    </section>
  )
}
