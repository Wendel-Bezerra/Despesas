import { useMemo, useState } from 'react'
import type { Transaction } from '../types'
import { formatCurrency } from '../utils/format'
import { getCategoryColor } from '../utils/colors'
import { getTotalValue } from '../utils/totals'

interface Props {
  items: Transaction[]
  title?: string
}

interface Category {
  type: string
  total: number
  percentage: number
  color: string
}

const SIZE = 200
const STROKE_WIDTH = 28
const RADIUS = (SIZE - STROKE_WIDTH) / 2
const CENTER = SIZE / 2
const CIRCUMFERENCE = 2 * Math.PI * RADIUS

export function CategoryChart({ items, title = 'Por categoria' }: Props) {
  const [hovered, setHovered] = useState<string | null>(null)

  const { categories, total } = useMemo(() => {
    const grouped = new Map<string, number>()
    for (const t of items) {
      grouped.set(t.type, (grouped.get(t.type) ?? 0) + getTotalValue(t))
    }
    const sum = Array.from(grouped.values()).reduce((s, v) => s + v, 0)
    const cats: Category[] = Array.from(grouped.entries())
      .sort((a, b) => b[1] - a[1])
      .map(([type, amount]) => ({
        type,
        total: amount,
        percentage: sum === 0 ? 0 : (amount / sum) * 100,
        color: getCategoryColor(type),
      }))
    return { categories: cats, total: sum }
  }, [items])

  if (items.length === 0) return null

  let cumulative = 0

  return (
    <section className="card p-6 sm:p-8 mb-8">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-lg font-semibold text-amber">{title}</h2>
        <span className="text-xs text-amber/50">
          {categories.length} {categories.length === 1 ? 'categoria' : 'categorias'}
        </span>
      </div>

      <div className="flex flex-col sm:flex-row gap-8 items-center">
        <div className="relative shrink-0" style={{ width: SIZE, height: SIZE }}>
          <svg
            width={SIZE}
            height={SIZE}
            viewBox={`0 0 ${SIZE} ${SIZE}`}
            className="-rotate-90"
            aria-hidden="true"
          >
            <circle
              cx={CENTER}
              cy={CENTER}
              r={RADIUS}
              fill="none"
              stroke="rgba(224, 181, 131, 0.08)"
              strokeWidth={STROKE_WIDTH}
            />
            {categories.map((cat) => {
              const dashLength = (cat.percentage / 100) * CIRCUMFERENCE
              const dashOffset = -(cumulative / 100) * CIRCUMFERENCE
              const isHovered = hovered === cat.type
              const dimmed = hovered !== null && !isHovered
              cumulative += cat.percentage
              return (
                <circle
                  key={cat.type}
                  cx={CENTER}
                  cy={CENTER}
                  r={RADIUS}
                  fill="none"
                  stroke={cat.color}
                  strokeWidth={STROKE_WIDTH}
                  strokeLinecap="butt"
                  strokeDasharray={`${dashLength} ${CIRCUMFERENCE - dashLength}`}
                  strokeDashoffset={dashOffset}
                  style={{
                    opacity: dimmed ? 0.3 : 1,
                    transition: 'opacity 180ms cubic-bezier(0.23, 1, 0.32, 1)',
                  }}
                  onMouseEnter={() => setHovered(cat.type)}
                  onMouseLeave={() => setHovered(null)}
                />
              )
            })}
          </svg>

          <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
            {hovered ? (
              <>
                <p className="text-[10px] uppercase tracking-widest text-amber/50 max-w-[140px] text-center truncate">
                  {hovered}
                </p>
                <p
                  className="text-lg font-bold tabular-nums mt-0.5"
                  style={{ color: getCategoryColor(hovered) }}
                >
                  {categories.find((c) => c.type === hovered)?.percentage.toFixed(1)}%
                </p>
                <p className="text-xs text-amber/60 tabular-nums mt-0.5">
                  {formatCurrency(categories.find((c) => c.type === hovered)?.total ?? 0)}
                </p>
              </>
            ) : (
              <>
                <p className="text-[10px] uppercase tracking-widest text-amber/50">Total</p>
                <p className="text-lg font-bold text-amber tabular-nums mt-0.5">
                  {formatCurrency(total)}
                </p>
              </>
            )}
          </div>
        </div>

        <ul className="flex-1 w-full space-y-1">
          {categories.map((cat) => {
            const isHovered = hovered === cat.type
            const dimmed = hovered !== null && !isHovered
            return (
              <li
                key={cat.type}
                className="flex items-center gap-3 rounded-lg px-2 py-1.5 cursor-default"
                style={{
                  opacity: dimmed ? 0.4 : 1,
                  background: isHovered ? 'rgba(224, 181, 131, 0.06)' : 'transparent',
                  transition:
                    'opacity 180ms cubic-bezier(0.23, 1, 0.32, 1), background-color 150ms ease',
                }}
                onMouseEnter={() => setHovered(cat.type)}
                onMouseLeave={() => setHovered(null)}
              >
                <span
                  className="w-3 h-3 rounded-sm shrink-0"
                  style={{ background: cat.color }}
                />
                <span className="text-amber/90 font-medium flex-1 truncate text-sm">
                  {cat.type}
                </span>
                <span className="text-amber/60 text-xs tabular-nums hidden sm:inline">
                  {formatCurrency(cat.total)}
                </span>
                <span className="font-semibold text-sm tabular-nums w-14 text-right"
                      style={{ color: cat.color }}>
                  {cat.percentage.toFixed(1)}%
                </span>
              </li>
            )
          })}
        </ul>
      </div>
    </section>
  )
}
