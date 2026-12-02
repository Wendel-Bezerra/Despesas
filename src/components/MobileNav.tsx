import { NAV_ITEMS } from './nav'
import type { View } from '../types'

interface Props {
  view: View
  onNavigate: (view: View) => void
}

/* Bottom tab bar — replaces the sidebar below `lg`. */
export function MobileNav({ view, onNavigate }: Props) {
  const index = NAV_ITEMS.findIndex((i) => i.key === view)
  return (
    <nav
      className="lg:hidden fixed bottom-0 inset-x-0 z-20 bg-panel/95 backdrop-blur
                 border-t border-line flex
                 pb-[env(safe-area-inset-bottom)]"
    >
      {/* One cell wide, moved by whole cells: translateX(100%) is exactly one tab. */}
      {index >= 0 && (
        <span
          aria-hidden
          className="nav-indicator absolute left-0 top-2.5 flex justify-center pointer-events-none"
          style={{ width: `${100 / NAV_ITEMS.length}%`, transform: `translateX(${index * 100}%)` }}
        >
          <span className="w-8 h-6 rounded-lg bg-night" />
        </span>
      )}
      {NAV_ITEMS.map((item) => {
        const active = view === item.key
        return (
          <button
            key={item.key}
            type="button"
            onClick={() => onNavigate(item.key)}
            className={`press relative flex-1 flex flex-col items-center gap-1 py-2.5 text-[11px] font-medium
                        ${
                          active ? 'text-ink' : 'text-ink-faint'
                        }`}
          >
            <span
              className={`w-8 h-6 rounded-lg flex items-center justify-center text-[13px]
                          transition-colors duration-150 ${active ? 'text-white' : ''}`}
            >
              {item.icon}
            </span>
            {item.short}
          </button>
        )
      })}
    </nav>
  )
}
