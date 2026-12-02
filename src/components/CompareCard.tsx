import { formatCurrencyShort, formatPercent } from '../utils/format'
import { formatMonthLabel } from '../utils/months'
import type { Delta, MonthComparison } from '../utils/compare'

const MAX_ROWS = 4

/* Spending more is bad (out color), spending less is good (in color). */
const toneOf = (d: Delta) =>
  d.diff > 0 ? 'text-money-out' : d.diff < 0 ? 'text-money-in' : 'text-ink-faint'

const changeLabel = (d: Delta) => {
  if (d.status === 'same') return 'igual'
  if (d.status === 'new') return '↑ novo'
  if (d.status === 'gone') return '↓ zerou'
  /* 0.4% would print as "0%" next to an arrow. */
  const pct = Math.abs(d.pct ?? 0)
  return `${d.diff > 0 ? '↑' : '↓'} ${pct < 1 ? '<1%' : formatPercent(pct)}`
}

const signed = (n: number) => `${n > 0 ? '+' : n < 0 ? '−' : ''}${formatCurrencyShort(Math.abs(n))}`

export function CompareCard({ comparison }: { comparison: MonthComparison }) {
  const { categories, total, previousMonth } = comparison
  const rows = categories.slice(0, MAX_ROWS)
  const hidden = categories.length - rows.length
  /* 'outubro de 2026' → 'outubro': the year is noise right next to the month being viewed. */
  const prevName = formatMonthLabel(previousMonth).split(' ')[0]

  return (
    <div className="card p-5 sm:p-6">
      <div className="flex items-baseline justify-between gap-3 mb-1">
        <h3 className="card-title">Comparado a {prevName}</h3>
        <span className={`text-[12.5px] font-semibold tabular-nums whitespace-nowrap ${toneOf(total)}`}>
          {changeLabel(total)}
        </span>
      </div>
      <p className="text-[12.5px] text-ink-faint mb-3 tabular-nums">
        {total.status === 'same'
          ? `Mesmo total do mês anterior: ${formatCurrencyShort(total.current)}.`
          : `Gastou ${formatCurrencyShort(Math.abs(total.diff))} a ${
              total.diff > 0 ? 'mais' : 'menos'
            }: ${formatCurrencyShort(total.current)} contra ${formatCurrencyShort(total.previous)}.`}
      </p>

      {rows.length === 0 ? (
        <p className="text-[13px] text-ink-muted">Nenhuma categoria mudou.</p>
      ) : (
        /* Two columns on wide screens: a full-width card with four short rows looks empty. */
        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8">
          {rows.map((c) => (
            <div
              key={c.key}
              className="flex items-center gap-2.5 py-2"
            >
              <span className="w-2.5 h-2.5 rounded-[3px] flex-none" style={{ background: c.color }} />
              <span className="flex-1 min-w-0 text-[13.5px] truncate">{c.label}</span>
              <span className={`text-[12.5px] font-semibold tabular-nums whitespace-nowrap ${toneOf(c)}`}>
                {changeLabel(c)}
              </span>
              <span className="text-[13px] font-semibold tabular-nums whitespace-nowrap min-w-[72px] text-right">
                {signed(c.diff)}
              </span>
            </div>
          ))}
        </div>
      )}
      {hidden > 0 && (
        <p className="text-[11.5px] text-ink-faint mt-2.5">
          + {hidden} {hidden === 1 ? 'outra categoria mudou' : 'outras categorias mudaram'}
        </p>
      )}
    </div>
  )
}
