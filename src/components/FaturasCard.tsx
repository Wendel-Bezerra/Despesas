import type { Actions } from '../data/actions'
import { cardUsed, openFatura } from '../utils/cards'
import { formatCurrencyShort, formatDateShort } from '../utils/format'
import { formatMonthLabel } from '../utils/months'
import type { AppData } from '../types'

/* Next unpaid fatura of each card, with what's left of the limit. */
export function FaturasCard({ data, actions }: { data: AppData; actions: Actions }) {
  const cards = data.settings.cards ?? []
  if (cards.length === 0) return null
  const active = data.settings.activeMonth
  return (
    <div className="card p-5 sm:p-6">
      <h3 className="card-title mb-3">Faturas</h3>
      <div className="flex flex-col gap-3.5">
        {cards.map((card) => {
          const f = openFatura(data, card, active)
          const used = cardUsed(data, card, active)
          return (
            <div key={card.id} className="flex items-center gap-3">
              <span className="w-2.5 h-8 rounded-full flex-none" style={{ background: card.color }} />
              <div className="flex-1 min-w-0">
                <div className="text-[13.5px] font-medium truncate">{card.name}</div>
                <div className="text-[11.5px] text-ink-faint">
                  {f
                    ? `${formatMonthLabel(f.month)} · vence ${formatDateShort(`${f.dueDate}T12:00:00`)}`
                    : 'nenhuma fatura em aberto'}
                  {card.limit ? ` · livre ${formatCurrencyShort(Math.max(0, card.limit - used))}` : ''}
                </div>
              </div>
              {f && (
                <>
                  <span className="text-[13.5px] font-semibold tabular-nums text-money-out">
                    {formatCurrencyShort(f.total)}
                  </span>
                  <button
                    type="button"
                    onClick={() => actions.toggleFaturaPaid(card.id, f.month)}
                    className="press rounded-full px-2.5 py-1 text-[11px] font-semibold bg-money-in-soft text-money-in"
                  >
                    pagar
                  </button>
                </>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}
