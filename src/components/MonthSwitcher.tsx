import { useEffect, useState } from 'react'
import { formatMonthLabel, nextMonthKey, prevMonthKey, type MonthKey } from '../utils/months'

interface Props {
  selectedMonth: MonthKey
  activeMonth: MonthKey
  onSelect: (month: MonthKey) => void
  onCloseMonth: () => void
}

export function MonthSwitcher({ selectedMonth, activeMonth, onSelect, onCloseMonth }: Props) {
  const [confirming, setConfirming] = useState(false)
  const isViewingActive = selectedMonth === activeMonth
  const canGoNext = selectedMonth < activeMonth

  /* Reset confirmation after 3s of inactivity */
  useEffect(() => {
    if (!confirming) return
    const t = setTimeout(() => setConfirming(false), 3000)
    return () => clearTimeout(t)
  }, [confirming])

  /* Reset confirmation if user navigates away from active month */
  useEffect(() => {
    if (!isViewingActive) setConfirming(false)
  }, [isViewingActive])

  const handleClose = () => {
    if (!confirming) {
      setConfirming(true)
      return
    }
    onCloseMonth()
    setConfirming(false)
  }

  const goPrev = () => onSelect(prevMonthKey(selectedMonth))
  const goNext = () => {
    if (!canGoNext) return
    onSelect(nextMonthKey(selectedMonth))
  }

  return (
    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-8">
      {/* Month nav pill */}
      <div className="inline-flex items-center bg-mirage-800/40 border border-amber/15 rounded-xl p-1 self-start">
        <button
          type="button"
          onClick={goPrev}
          aria-label="Mês anterior"
          className="p-2 rounded-lg text-amber/80 hover:text-amber hover:bg-amber/10 active:scale-[0.94] transition-[transform,color,background-color] duration-150 ease-out-expo"
        >
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none"
               stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"
               className="w-4 h-4">
            <path d="M15 18l-6-6 6-6" />
          </svg>
        </button>

        <div className="px-3 min-w-[140px] text-center">
          <p className="text-sm font-semibold text-amber capitalize tabular-nums leading-tight">
            {formatMonthLabel(selectedMonth)}
          </p>
          {!isViewingActive && (
            <p className="text-[10px] uppercase tracking-widest text-amber/50 mt-0.5">
              mês fechado
            </p>
          )}
        </div>

        <button
          type="button"
          onClick={goNext}
          disabled={!canGoNext}
          aria-label="Próximo mês"
          className="p-2 rounded-lg text-amber/80 hover:text-amber hover:bg-amber/10 active:scale-[0.94]
                     disabled:opacity-25 disabled:hover:bg-transparent disabled:active:scale-100 disabled:cursor-not-allowed
                     transition-[transform,color,background-color] duration-150 ease-out-expo"
        >
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none"
               stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"
               className="w-4 h-4">
            <path d="M9 18l6-6-6-6" />
          </svg>
        </button>
      </div>

      {/* Close month — only visible on the active month */}
      {isViewingActive && (
        <button
          type="button"
          onClick={handleClose}
          className={
            confirming
              ? 'btn-primary self-start sm:self-auto'
              : 'btn-ghost self-start sm:self-auto'
          }
          style={{
            transition:
              'background-color 200ms cubic-bezier(0.23, 1, 0.32, 1), border-color 200ms cubic-bezier(0.23, 1, 0.32, 1), color 200ms cubic-bezier(0.23, 1, 0.32, 1), transform 150ms cubic-bezier(0.23, 1, 0.32, 1)',
          }}
        >
          {confirming ? (
            <>
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none"
                   stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"
                   className="w-4 h-4">
                <path d="M20 6L9 17l-5-5" />
              </svg>
              Confirmar fechamento
            </>
          ) : (
            <>
              Fechar mês
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none"
                   stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
                   className="w-4 h-4">
                <path d="M5 12h14M13 5l7 7-7 7" />
              </svg>
            </>
          )}
        </button>
      )}
    </div>
  )
}
