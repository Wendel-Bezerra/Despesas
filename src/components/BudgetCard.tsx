import { formatCurrencyShort } from '../utils/format'
import type { BudgetLine } from '../utils/finance'

/* Bar stays the category color until 80%, then warns; past 100% it turns red and caps. */
const barColor = (l: BudgetLine) => (l.ratio > 1 ? 'rgb(var(--out))' : l.ratio >= 0.8 ? '#ef8f4a' : l.color)

export function BudgetCard({ lines }: { lines: BudgetLine[] }) {
  const over = lines.filter((l) => l.ratio > 1).length

  return (
    <div className="card p-5 sm:p-6">
      <div className="flex items-baseline justify-between mb-4">
        <h3 className="card-title">Orçamento do mês</h3>
        <span className={`text-[12.5px] ${over > 0 ? 'text-money-out font-semibold' : 'text-ink-faint'}`}>
          {over > 0
            ? `${over} ${over === 1 ? 'categoria passou' : 'categorias passaram'} do limite`
            : 'dentro do planejado'}
        </span>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-4">
        {lines.map((l) => (
          <div key={l.key}>
            <div className="flex justify-between text-[13px] mb-1.5 tabular-nums">
              <span className="font-medium">{l.label}</span>
              <span className={l.ratio > 1 ? 'text-money-out font-semibold' : 'text-ink-muted'}>
                {formatCurrencyShort(l.spent)} de {formatCurrencyShort(l.limit)}
              </span>
            </div>
            <div className="h-2.5 bg-track rounded-md overflow-hidden">
              {/* scaleX instead of width: composited, no layout per frame. */}
              <div
                className="h-full w-full rounded-md origin-left transition-transform duration-300"
                style={{
                  transform: `scaleX(${Math.min(1, l.ratio)})`,
                  background: barColor(l),
                  transitionTimingFunction: 'var(--ease-out)',
                }}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
