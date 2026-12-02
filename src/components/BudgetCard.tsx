import { budgetAlerts, type BudgetAlert } from '../utils/compare'
import { formatCurrencyShort } from '../utils/format'
import type { BudgetLine } from '../utils/finance'

/* Bar stays the category color until 80%, then warns; at 100% it turns red and caps. */
const barColor = (l: BudgetAlert) =>
  l.level === 'over' ? 'rgb(var(--out))' : l.level === 'warn' ? 'rgb(var(--warn))' : l.color

const tone = (l: BudgetAlert) =>
  l.level === 'over'
    ? 'text-money-out font-semibold'
    : l.level === 'warn'
      ? 'text-warn font-semibold'
      : 'text-ink-faint'

const note = (l: BudgetAlert) =>
  l.level === 'over'
    ? l.exceeded > 0
      ? `estourou ${formatCurrencyShort(l.exceeded)}`
      : 'estourou · limite atingido'
    : l.level === 'warn'
      ? `quase no limite · resta ${formatCurrencyShort(l.remaining)}`
      : `resta ${formatCurrencyShort(l.remaining)}`

export function BudgetCard({ lines }: { lines: BudgetLine[] }) {
  /* Worst first, so the ones that need attention are never below the fold on a phone. */
  const alerts = budgetAlerts(lines)
  const over = alerts.filter((l) => l.level === 'over').length
  const warn = alerts.filter((l) => l.level === 'warn').length

  return (
    <div className="card p-5 sm:p-6">
      <div className="flex items-baseline justify-between gap-3 mb-4">
        <h3 className="card-title">Orçamento do mês</h3>
        <span
          className={`text-[12.5px] text-right ${
            over > 0
              ? 'text-money-out font-semibold'
              : warn > 0
                ? 'text-warn font-semibold'
                : 'text-ink-faint'
          }`}
        >
          {over > 0
            ? `${over} ${over === 1 ? 'estourou' : 'estouraram'}`
            : warn > 0
              ? `${warn} quase no limite`
              : 'dentro do planejado'}
        </span>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-4">
        {alerts.map((l) => (
          <div key={l.key}>
            <div className="flex justify-between gap-3 text-[13px] mb-1.5 tabular-nums">
              <span className="font-medium truncate">{l.label}</span>
              <span
                className={`whitespace-nowrap ${
                  l.level === 'over' ? 'text-money-out font-semibold' : 'text-ink-muted'
                }`}
              >
                {formatCurrencyShort(l.spent)} de {formatCurrencyShort(l.limit)}
              </span>
            </div>
            <div className="h-2.5 bg-track rounded-md overflow-hidden">
              {/* scaleX instead of width: composited, no layout per frame. */}
              <div
                className="bar-grow h-full w-full rounded-md origin-left transition-transform duration-300"
                style={{
                  transform: `scaleX(${Math.min(1, l.ratio)})`,
                  background: barColor(l),
                  transitionTimingFunction: 'var(--ease-out)',
                }}
              />
            </div>
            <div className={`mt-1.5 text-[11.5px] tabular-nums ${tone(l)}`}>{note(l)}</div>
          </div>
        ))}
      </div>
    </div>
  )
}
