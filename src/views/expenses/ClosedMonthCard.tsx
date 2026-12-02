import { formatMonthLabel, type MonthKey } from '../../utils/months'

interface Props {
  selectedMonth: MonthKey
  activeMonth: MonthKey
  onGoToActiveMonth: () => void
}

/* Stands in for the form when the month on screen is closed. */
export function ClosedMonthCard({ selectedMonth, activeMonth, onGoToActiveMonth }: Props) {
  return (
    <div className="card p-5 sm:p-6 lg:sticky lg:top-0">
      <h3 className="card-title">Mês fechado</h3>
      <p className="text-[13.5px] text-ink-muted mt-1.5 capitalize">
        {formatMonthLabel(selectedMonth)} já foi fechado.
      </p>
      <p className="text-[13px] text-ink-faint mt-3">
        Novas despesas entram no mês aberto. Você ainda pode editar e remover lançamentos deste
        mês.
      </p>
      <button
        type="button"
        onClick={onGoToActiveMonth}
        className="press w-full mt-5 bg-night hover:bg-night-hover text-white rounded-[11px] py-[13px]
                   text-sm font-semibold capitalize"
      >
        Ir para {formatMonthLabel(activeMonth)}
      </button>
    </div>
  )
}
