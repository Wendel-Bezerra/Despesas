import { NAV_ITEMS } from './nav'
import type { View } from '../types'

interface Props {
  view: View
  onNavigate: (view: View) => void
}

/* Bottom tab bar — replaces the sidebar below `lg`. */
export function MobileNav({ view, onNavigate }: Props) {
  return (
    <nav
      className="lg:hidden fixed bottom-0 inset-x-0 z-20 bg-panel/95 backdrop-blur
                 border-t border-[#e9e8e2] flex
                 pb-[env(safe-area-inset-bottom)]"
    >
      {NAV_ITEMS.map((item) => {
        const active = view === item.key
        return (
          <button
            key={item.key}
            type="button"
            onClick={() => onNavigate(item.key)}
            className={`flex-1 flex flex-col items-center gap-1 py-2.5 text-[11px] font-medium
                        transition-colors duration-150 ${
                          active ? 'text-ink' : 'text-[#a9adb5]'
                        }`}
          >
            <span
              className={`w-8 h-6 rounded-lg flex items-center justify-center text-[13px]
                          transition-colors duration-150 ${
                            active ? 'bg-night text-white' : ''
                          }`}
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
