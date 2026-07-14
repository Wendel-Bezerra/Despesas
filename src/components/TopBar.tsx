import { formatMonthLabel, nextMonthKey, prevMonthKey, type MonthKey } from '../utils/months'
import type { View } from '../types'

const TITLES: Record<View, [string, string]> = {
  dashboard: ['Resumo geral', 'Como está o seu mês'],
  despesas: ['Despesas', 'Registre e acompanhe cada gasto'],
  investimentos: ['Investimentos', 'Sua carteira e o quanto ela rende'],
  relatorios: ['Relatórios', 'Entradas, saídas e evolução'],
  ajustes: ['Ajustes', 'Configure sua renda mensal'],
}

interface Props {
  view: View
  selectedMonth: MonthKey
  activeMonth: MonthKey
  onSelectMonth: (month: MonthKey) => void
  onCloseMonth: () => void
  onNewExpense: () => void
}

export function TopBar({
  view,
  selectedMonth,
  activeMonth,
  onSelectMonth,
  onCloseMonth,
  onNewExpense,
}: Props) {
  const [title, subtitle] = TITLES[view]
  const isViewingActiveMonth = selectedMonth === activeMonth
  /* Investments are cumulative — the month control would be misleading there. */
  const showMonthControl = view !== 'investimentos' && view !== 'ajustes'

  const secondaryButton =
    'bg-white border border-[#e6e5df] rounded-[11px] px-[14px] py-[9px] text-[13px] sm:text-[13.5px] ' +
    'font-medium text-ink-muted hover:text-ink hover:border-[#d8d7d0] transition-colors duration-150'

  return (
    <header
      className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between
                 px-4 sm:px-6 lg:px-10 pt-4 sm:pt-[26px] pb-4 sm:pb-[22px]
                 border-b border-[#eae9e3]"
    >
      <div className="flex items-center gap-3">
        {/* The sidebar carries the brand on desktop; on mobile it lives here. */}
        <svg viewBox="0 0 100 100" className="w-9 h-9 flex-none lg:hidden">
          <rect width="100" height="100" rx="24" fill="#12161c" />
          <g fill="none" strokeWidth="13" strokeLinecap="round" transform="rotate(-90 50 50)">
            <circle cx="50" cy="50" r="34" stroke="#25b06b" strokeDasharray="96 118" />
            <circle cx="50" cy="50" r="34" stroke="#4f7ce6" strokeDasharray="60 154" strokeDashoffset="-104" />
            <circle cx="50" cy="50" r="34" stroke="#e85d54" strokeDasharray="38 176" strokeDashoffset="-172" />
          </g>
        </svg>

        <div className="min-w-0">
          <h1 className="font-display text-xl sm:text-[26px] font-semibold tracking-[-0.025em] leading-[1.15] truncate">
            {title}
          </h1>
          <p className="text-[#797e88] text-[12.5px] sm:text-[13.5px] mt-0.5 sm:mt-[3px] truncate">
            {subtitle}
          </p>
        </div>
      </div>

      <div className="flex items-center flex-wrap gap-2 sm:gap-3">
        {showMonthControl && (
          <div className="flex items-center gap-1 bg-white border border-[#e6e5df] rounded-[11px] p-1">
            <button
              type="button"
              onClick={() => onSelectMonth(prevMonthKey(selectedMonth))}
              title="Mês anterior"
              aria-label="Mês anterior"
              className="w-8 h-8 sm:w-7 sm:h-7 rounded-lg text-ink-faint hover:bg-[#f2f1ec]
                         hover:text-ink transition-colors duration-150"
            >
              ‹
            </button>

            <div className="flex items-center gap-2 px-1 sm:px-2 text-[13px] sm:text-[13.5px] font-medium capitalize whitespace-nowrap">
              <span
                className="w-[7px] h-[7px] rounded-full flex-none"
                style={{ background: isViewingActiveMonth ? '#25b06b' : '#c4c3bc' }}
                title={isViewingActiveMonth ? 'Mês aberto' : 'Mês fechado'}
              />
              {formatMonthLabel(selectedMonth)}
            </div>

            <button
              type="button"
              onClick={() => onSelectMonth(nextMonthKey(selectedMonth))}
              disabled={isViewingActiveMonth}
              title={isViewingActiveMonth ? 'Este é o mês aberto' : 'Próximo mês'}
              aria-label="Próximo mês"
              className="w-8 h-8 sm:w-7 sm:h-7 rounded-lg text-ink-faint hover:bg-[#f2f1ec]
                         hover:text-ink transition-colors duration-150
                         disabled:opacity-30 disabled:hover:bg-transparent"
            >
              ›
            </button>
          </div>
        )}

        {showMonthControl && isViewingActiveMonth && (
          <button
            type="button"
            onClick={onCloseMonth}
            title={`Fechar ${formatMonthLabel(activeMonth)} e abrir o próximo`}
            className={secondaryButton}
          >
            Fechar mês
          </button>
        )}

        {showMonthControl && !isViewingActiveMonth && (
          <button
            type="button"
            onClick={() => onSelectMonth(activeMonth)}
            className={secondaryButton}
          >
            Ir para mês aberto
          </button>
        )}

        <button
          type="button"
          onClick={onNewExpense}
          className="ml-auto lg:ml-0 bg-night hover:bg-black text-white rounded-[11px]
                     px-4 sm:px-[18px] py-[10px] sm:py-[11px] text-[13px] sm:text-[13.5px]
                     font-semibold flex items-center gap-[7px] whitespace-nowrap
                     transition-colors duration-150"
        >
          <span className="text-base leading-none">＋</span>
          <span className="hidden sm:inline">Nova despesa</span>
          <span className="sm:hidden">Despesa</span>
        </button>
      </div>
    </header>
  )
}
