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

  return (
    <header className="flex items-center justify-between px-10 pt-[26px] pb-[22px] border-b border-[#eae9e3]">
      <div>
        <h1 className="font-display text-[26px] font-semibold tracking-[-0.025em] leading-[1.1]">
          {title}
        </h1>
        <p className="text-[#797e88] text-[13.5px] mt-[3px]">{subtitle}</p>
      </div>

      <div className="flex items-center gap-3">
        {showMonthControl && (
          <div className="flex items-center gap-1 bg-white border border-[#e6e5df] rounded-[11px] p-1">
            <button
              type="button"
              onClick={() => onSelectMonth(prevMonthKey(selectedMonth))}
              title="Mês anterior"
              className="w-7 h-7 rounded-lg text-ink-faint hover:bg-[#f2f1ec] hover:text-ink
                         transition-colors duration-150"
            >
              ‹
            </button>

            <div className="flex items-center gap-2 px-2 text-[13.5px] font-medium capitalize">
              <span
                className="w-[7px] h-[7px] rounded-full"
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
              className="w-7 h-7 rounded-lg text-ink-faint hover:bg-[#f2f1ec] hover:text-ink
                         transition-colors duration-150 disabled:opacity-30 disabled:hover:bg-transparent"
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
            className="bg-white border border-[#e6e5df] rounded-[11px] px-[14px] py-[9px] text-[13.5px]
                       font-medium text-ink-muted hover:text-ink hover:border-[#d8d7d0]
                       transition-colors duration-150"
          >
            Fechar mês
          </button>
        )}

        {!isViewingActiveMonth && showMonthControl && (
          <button
            type="button"
            onClick={() => onSelectMonth(activeMonth)}
            className="bg-white border border-[#e6e5df] rounded-[11px] px-[14px] py-[9px] text-[13.5px]
                       font-medium text-ink-muted hover:text-ink hover:border-[#d8d7d0]
                       transition-colors duration-150"
          >
            Ir para mês aberto
          </button>
        )}

        <button
          type="button"
          onClick={onNewExpense}
          className="bg-night hover:bg-black text-white rounded-[11px] px-[18px] py-[11px] text-[13.5px]
                     font-semibold flex items-center gap-[7px] transition-colors duration-150"
        >
          <span className="text-base leading-none">＋</span> Nova despesa
        </button>
      </div>
    </header>
  )
}
