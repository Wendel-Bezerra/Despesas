import type { TransactionKind } from '../types'

interface Props {
  active: TransactionKind
  onChange: (kind: TransactionKind) => void
  counts: Record<TransactionKind, number>
}

const TABS: Array<{ kind: TransactionKind; label: string }> = [
  { kind: 'expense', label: 'Despesas' },
  { kind: 'investment', label: 'Investimentos' },
]

export function Tabs({ active, onChange, counts }: Props) {
  const activeIndex = TABS.findIndex((t) => t.kind === active)

  return (
    <div
      role="tablist"
      className="relative grid grid-cols-2 bg-mirage-800/40 border border-amber/15 rounded-2xl p-1 mb-8"
    >
      {/* Sliding pill — translateX by 100% of its own width slides to next column */}
      <div
        aria-hidden="true"
        className="absolute inset-y-1 left-1 w-[calc(50%-0.25rem)] rounded-xl bg-amber shadow-glow"
        style={{
          transform: `translateX(${activeIndex * 100}%)`,
          transition: 'transform 240ms cubic-bezier(0.23, 1, 0.32, 1)',
        }}
      />

      {TABS.map((tab) => {
        const isActive = tab.kind === active
        return (
          <button
            key={tab.kind}
            type="button"
            role="tab"
            aria-selected={isActive}
            onClick={() => onChange(tab.kind)}
            className="relative z-10 py-2.5 px-4 rounded-xl text-sm font-semibold
                       flex items-center justify-center gap-2
                       transition-colors duration-200 ease-out
                       active:scale-[0.98]"
            style={{
              color: isActive ? '#16263A' : 'rgba(224, 181, 131, 0.7)',
              transition:
                'color 200ms cubic-bezier(0.23, 1, 0.32, 1), transform 150ms cubic-bezier(0.23, 1, 0.32, 1)',
            }}
          >
            {tab.label}
            <span
              className="text-xs tabular-nums px-1.5 py-0.5 rounded-md"
              style={{
                background: isActive ? 'rgba(22, 38, 58, 0.18)' : 'rgba(224, 181, 131, 0.10)',
                transition: 'background-color 200ms cubic-bezier(0.23, 1, 0.32, 1)',
              }}
            >
              {counts[tab.kind]}
            </span>
          </button>
        )
      })}
    </div>
  )
}
