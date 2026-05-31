import { useState } from 'react'
import type { Transaction } from '../types'
import { formatCurrency, formatDate } from '../utils/format'
import { getCategoryColor } from '../utils/colors'
import { getTotalValue, getYieldTotal } from '../utils/totals'
import { YieldInput } from './YieldInput'

interface Props {
  items: Transaction[]
  title: string
  emptyMessage: string
  emptySubtitle: string
  onRemove: (id: string) => void
  onAddYield?: (id: string, amount: number) => void
}

/* Sage tone from category palette — reserved for positive yield indicator */
const YIELD_COLOR = '#A8C09A'

export function ExpenseList({
  items,
  title,
  emptyMessage,
  emptySubtitle,
  onRemove,
  onAddYield,
}: Props) {
  const [yieldOpenFor, setYieldOpenFor] = useState<string | null>(null)

  if (items.length === 0) {
    return (
      <section className="card p-10 text-center">
        <div className="w-14 h-14 rounded-full bg-amber/10 border border-amber/30 mx-auto mb-4 flex items-center justify-center">
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none"
               stroke="#E0B583" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"
               className="w-7 h-7">
            <rect x="3" y="6" width="18" height="14" rx="2" />
            <path d="M3 10h18M8 3v4M16 3v4" />
          </svg>
        </div>
        <p className="text-amber/80 font-medium">{emptyMessage}</p>
        <p className="text-sm text-amber/50 mt-1">{emptySubtitle}</p>
      </section>
    )
  }

  return (
    <section className="card overflow-hidden">
      <div className="px-6 py-4 border-b border-amber/15 flex items-center justify-between">
        <h2 className="text-lg font-semibold text-amber">{title}</h2>
        <span className="text-xs text-amber/50">
          {items.length} {items.length === 1 ? 'item' : 'itens'}
        </span>
      </div>

      <ul role="list" className="divide-y divide-amber/10">
        {items.map((item, i) => {
          const color = getCategoryColor(item.type)
          const yieldTotal = getYieldTotal(item)
          const totalValue = getTotalValue(item)
          const showYieldChip = yieldTotal !== 0
          const canAddYield = item.kind === 'investment' && !!onAddYield
          const isYieldOpen = yieldOpenFor === item.id

          return (
            <li
              key={item.id}
              className="stagger-enter group"
              style={{ animationDelay: `${Math.min(i, 8) * 40}ms` }}
            >
              <div className="flex items-center justify-between px-6 py-4 hover:bg-amber/[0.04] transition-colors duration-150">
                <div className="flex items-center gap-4 min-w-0">
                  <div
                    className="w-10 h-10 rounded-lg flex items-center justify-center shrink-0"
                    style={{
                      background: `${color}1A`,
                      border: `1px solid ${color}55`,
                    }}
                  >
                    <span className="font-semibold text-sm" style={{ color }}>
                      {item.type.charAt(0).toUpperCase()}
                    </span>
                  </div>
                  <div className="min-w-0">
                    <p className="text-amber font-medium truncate">{item.type}</p>
                    {item.description && (
                      <p className="text-xs text-amber/70 truncate" title={item.description}>
                        {item.description}
                      </p>
                    )}
                    <p className="text-xs text-amber/50">{formatDate(item.createdAt)}</p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <div className="flex flex-col items-end">
                    <span className="text-amber font-semibold tabular-nums">
                      {formatCurrency(totalValue)}
                    </span>
                    {showYieldChip && (
                      <span
                        className="text-[11px] font-medium tabular-nums flex items-center gap-0.5"
                        style={{ color: YIELD_COLOR }}
                        title={`Principal: ${formatCurrency(item.amount)}`}
                      >
                        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none"
                             stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"
                             className="w-3 h-3">
                          <path d="M7 17L17 7M17 7H8M17 7v9" />
                        </svg>
                        {formatCurrency(yieldTotal)}
                      </span>
                    )}
                  </div>

                  {canAddYield && (
                    <button
                      onClick={() => setYieldOpenFor(isYieldOpen ? null : item.id)}
                      className="ml-1 text-xs font-medium px-2.5 py-1.5 rounded-lg
                                 border border-amber/25 text-amber/80
                                 hover:border-amber hover:text-amber hover:bg-amber/10
                                 active:scale-[0.96]
                                 transition-[transform,color,border-color,background-color] duration-150 ease-out-expo
                                 flex items-center gap-1"
                      aria-expanded={isYieldOpen}
                      aria-label="Adicionar rendimento"
                    >
                      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none"
                           stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"
                           className="w-3.5 h-3.5">
                        <path d="M12 5v14M5 12h14" />
                      </svg>
                      <span className="hidden sm:inline">Rendimento</span>
                    </button>
                  )}

                  <button
                    onClick={() => onRemove(item.id)}
                    className="btn-danger opacity-0 group-hover:opacity-100 focus:opacity-100"
                    aria-label={`Remover ${item.type}`}
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none"
                         stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
                         className="w-4 h-4">
                      <path d="M3 6h18M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
                    </svg>
                  </button>
                </div>
              </div>

              {canAddYield && isYieldOpen && (
                <YieldInput
                  onSubmit={(amount) => {
                    onAddYield!(item.id, amount)
                    setYieldOpenFor(null)
                  }}
                  onClose={() => setYieldOpenFor(null)}
                />
              )}
            </li>
          )
        })}
      </ul>
    </section>
  )
}
