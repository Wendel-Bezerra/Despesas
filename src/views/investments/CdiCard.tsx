import { useEffect, useMemo, useState } from 'react'
import type { Actions } from '../../data/actions'
import { parseMoney } from '../../utils/money'
import { cdiMonthlyRate, needsCdi } from '../../utils/investments'
import { formatRate2 } from '../../utils/format'
import type { Transaction } from '../../types'
import { decimalInput } from './useInvestmentForm'

interface Props {
  investments: Transaction[]
  /* settings.cdiAnnual — CDI in % per year, typed by the user */
  cdiAnnual?: number
  actions: Actions
}

/* "CDI atual" — the rate every "% do CDI" investment is paid from. */
export function CdiCard({ investments, cdiAnnual, actions }: Props) {
  const [cdiText, setCdiText] = useState(() => decimalInput(cdiAnnual))
  const cdiMissing = !(cdiAnnual && cdiAnnual > 0)
  const waitingCdi = useMemo(
    () => investments.filter((i) => needsCdi(i, cdiAnnual)).length,
    [investments, cdiAnnual],
  )

  /* Another device (or an undo) may change the saved CDI. */
  useEffect(() => {
    setCdiText(decimalInput(cdiAnnual))
  }, [cdiAnnual])

  const saveCdi = () => {
    const v = parseMoney(cdiText)
    const next = Number.isFinite(v) && v > 0 ? v : 0
    if (next !== (cdiAnnual ?? 0)) actions.setCdiAnnual(next)
  }

  return (
    <div className="card px-5 sm:px-6 py-3.5">
      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-2">
        <label htmlFor="cdi-annual" className="text-[13.5px] font-semibold">
          CDI atual
        </label>
        <input
          id="cdi-annual"
          type="text"
          inputMode="decimal"
          value={cdiText}
          onChange={(e) => setCdiText(e.target.value.replace(/[^\d.,]/g, ''))}
          onBlur={saveCdi}
          onKeyDown={(e) => {
            if (e.key !== 'Enter') return
            e.preventDefault()
            e.currentTarget.blur()
          }}
          placeholder="0,00"
          className="field !w-[92px] !py-2 text-right tabular-nums focus:border-money-invest"
        />
        <span className="text-[13px] text-ink-muted">% ao ano</span>
        {!cdiMissing && (
          <span className="text-[12px] text-ink-faint tabular-nums ml-auto">
            ≈ {formatRate2(cdiMonthlyRate(cdiAnnual))} ao mês
          </span>
        )}
      </div>
      <p
        className={`text-[12px] mt-1.5 ${
          waitingCdi > 0 ? 'text-money-out font-semibold' : 'text-ink-faint'
        }`}
      >
        {waitingCdi > 0
          ? `${waitingCdi} ${
              waitingCdi === 1 ? 'investimento rende' : 'investimentos rendem'
            } % do CDI e não ${waitingCdi === 1 ? 'vai' : 'vão'} render até você informar o CDI.`
          : 'Usado pelos investimentos em % do CDI. Atualize quando a Selic mudar.'}
      </p>
    </div>
  )
}
