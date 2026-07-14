import { NAV_ITEMS } from './nav'
import { formatCurrencyShort } from '../utils/format'
import type { View } from '../types'

interface Props {
  view: View
  onNavigate: (view: View) => void
  salary: number
  balance: number
  invested: number
}

/* Desktop navigation. Below `lg` this is replaced by <MobileNav />. */
export function Sidebar({ view, onNavigate, salary, balance, invested }: Props) {
  return (
    <aside className="hidden lg:flex w-64 flex-none bg-panel border-r border-[#e9e8e2] flex-col px-[18px] py-[26px] sticky top-0 h-screen">
      <div className="flex items-center gap-[11px] px-2 pb-1">
        <svg viewBox="0 0 100 100" className="w-[34px] h-[34px] flex-none">
          <rect width="100" height="100" rx="24" fill="#12161c" />
          <g fill="none" strokeWidth="13" strokeLinecap="round" transform="rotate(-90 50 50)">
            <circle cx="50" cy="50" r="34" stroke="#25b06b" strokeDasharray="96 118" />
            <circle cx="50" cy="50" r="34" stroke="#4f7ce6" strokeDasharray="60 154" strokeDashoffset="-104" />
            <circle cx="50" cy="50" r="34" stroke="#e85d54" strokeDasharray="38 176" strokeDashoffset="-172" />
          </g>
        </svg>
        <div>
          <div className="font-display font-bold text-[19px] tracking-[-0.02em] leading-none">
            Saldo
          </div>
          <div className="text-[11px] text-ink-faint tracking-[0.02em]">controle pessoal</div>
        </div>
      </div>

      <nav className="flex flex-col gap-[3px] mt-[30px]">
        {NAV_ITEMS.map((item) => {
          const active = view === item.key
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => onNavigate(item.key)}
              className={`flex items-center gap-3 w-full text-left rounded-[11px] px-[13px] py-[11px] text-sm
                          transition-colors duration-150 ${
                            active
                              ? 'bg-night text-white font-semibold'
                              : 'text-[#5f646d] font-medium hover:bg-[#f0efe9]'
                          }`}
            >
              <span
                className={`w-[22px] text-center text-sm ${
                  active ? 'text-white' : 'text-[#a9adb5]'
                }`}
              >
                {item.icon}
              </span>
              <span>{item.label}</span>
            </button>
          )
        })}
      </nav>

      <div className="mt-auto bg-night rounded-2xl px-[17px] py-4 text-white">
        <div className="text-[11px] text-[#8b93a0] tracking-[0.04em] uppercase">Salário mensal</div>
        <div className="font-display font-semibold text-[22px] mt-[5px] tracking-[-0.02em]">
          {formatCurrencyShort(salary)}
        </div>
        <div className="h-px bg-night-soft my-[13px]" />
        <div className="flex flex-col gap-2">
          <div className="flex justify-between text-[12.5px] text-[#aeb4be]">
            <span>Livre p/ gastar</span>
            <span
              className="font-semibold"
              style={{ color: balance >= 0 ? '#4ade80' : '#ff8a80' }}
            >
              {formatCurrencyShort(balance)}
            </span>
          </div>
          <div className="flex justify-between text-[12.5px] text-[#aeb4be]">
            <span>Investido</span>
            <span className="font-semibold text-[#7ea6f5]">
              {formatCurrencyShort(invested)}
            </span>
          </div>
        </div>
      </div>
    </aside>
  )
}
