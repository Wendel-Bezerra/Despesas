import { HoldButton } from './HoldButton'
import { Logo } from './Logo'
import { formatMonthLabel, nextMonthKey, prevMonthKey, type MonthKey } from '../utils/months'
import type { View } from '../types'

const TITLES: Record<View, [string, string]> = {
  dashboard: ['Resumo geral', 'Como está o seu mês'],
  despesas: ['Despesas', 'Registre e acompanhe cada gasto'],
  investimentos: ['Investimentos', 'Aplicações, rendimentos e resgates'],
  metas: ['Metas', 'Objetivos e reserva de emergência'],
  relatorios: ['Relatórios', 'Entradas, saídas e evolução'],
  ajustes: ['Ajustes', 'Renda, despesas fixas, orçamento e seus dados'],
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
  const showMonthControl = view !== 'ajustes' && view !== 'metas'

  const secondaryButton =
    'press bg-surface border border-line rounded-[11px] px-[14px] py-[9px] text-[13px] sm:text-[13.5px] ' +
    'font-medium text-ink-muted hover:text-ink hover:border-line-hover'

  return (
    <header
      className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between
                 px-4 sm:px-6 lg:px-10 pt-4 sm:pt-[26px] pb-4 sm:pb-[22px]
                 border-b border-line"
    >
      <div className="flex items-center gap-3">
        {/* The sidebar carries the brand on desktop; on mobile it lives here. */}
        <Logo className="w-9 h-9 lg:hidden" />

        <div className="min-w-0">
          <h1 className="font-display text-xl sm:text-[26px] font-semibold tracking-[-0.025em] leading-[1.15] truncate">
            {title}
          </h1>
          <p className="text-ink-muted text-[12.5px] sm:text-[13.5px] mt-0.5 sm:mt-[3px] truncate">
            {subtitle}
          </p>
        </div>
      </div>

      <div className="flex items-center flex-wrap gap-2 sm:gap-3">
        {showMonthControl && (
          <div className="flex items-center gap-1 bg-surface border border-line rounded-[11px] p-1">
            <button
              type="button"
              onClick={() => onSelectMonth(prevMonthKey(selectedMonth))}
              title="Mês anterior"
              aria-label="Mês anterior"
              className="press w-8 h-8 sm:w-7 sm:h-7 rounded-lg text-ink-faint hover:bg-track
                         hover:text-ink"
            >
              ‹
            </button>

            <div className="flex items-center gap-2 px-1 sm:px-2 text-[13px] sm:text-[13.5px] font-medium capitalize whitespace-nowrap">
              <span
                className="w-[7px] h-[7px] rounded-full flex-none"
                style={{ background: isViewingActiveMonth ? 'rgb(var(--in-bright))' : 'rgb(var(--ink-ghost))' }}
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
              className="press w-8 h-8 sm:w-7 sm:h-7 rounded-lg text-ink-faint hover:bg-track
                         hover:text-ink
                         disabled:opacity-30 disabled:hover:bg-transparent"
            >
              ›
            </button>
          </div>
        )}

        {showMonthControl && isViewingActiveMonth && (
          <HoldButton
            onConfirm={onCloseMonth}
            title={`Segure para fechar ${formatMonthLabel(activeMonth)} e abrir o próximo`}
            holdingLabel="Segure para fechar…"
            className={secondaryButton}
          >
            Fechar mês
          </HoldButton>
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
          title="Nova despesa (atalho: N)"
          className="press ml-auto lg:ml-0 bg-night hover:bg-night-hover text-white rounded-[11px]
                     px-4 sm:px-[18px] py-[10px] sm:py-[11px] text-[13px] sm:text-[13.5px]
                     font-semibold flex items-center gap-[7px] whitespace-nowrap"
        >
          <span className="text-base leading-none">＋</span>
          <span className="hidden sm:inline">Nova despesa</span>
          <span className="sm:hidden">Despesa</span>
        </button>
      </div>
    </header>
  )
}
