import { useEffect, useState } from 'react'
import { MoneyInput } from '../../components/MoneyInput'
import { formatCurrencyShort } from '../../utils/format'
import { formatMoneyInput, parseMoney } from '../../utils/money'
import { formatMonthLabel } from '../../utils/months'
import { ghostButton, sectionHint, sectionTitle, type SettingsProps } from './shared'

export function IncomeSection({ data, activeSummary, actions }: SettingsProps) {
  const month = data.settings.activeMonth
  const salary = activeSummary.salary
  const [value, setValue] = useState(salary > 0 ? formatMoneyInput(salary) : '')
  const [saved, setSaved] = useState(false)
  const [extraDesc, setExtraDesc] = useState('')
  const [extraAmount, setExtraAmount] = useState('')

  /* Reflect an external change (another device, a fresh load) without clobbering typing. */
  useEffect(() => {
    setValue(salary > 0 ? formatMoneyInput(salary) : '')
  }, [salary])

  useEffect(() => {
    if (!saved) return
    const t = setTimeout(() => setSaved(false), 1800)
    return () => clearTimeout(t)
  }, [saved])

  const parsed = parseMoney(value)
  const canSave = Number.isFinite(parsed) && parsed >= 0
  const extraParsed = parseMoney(extraAmount)
  const canAddExtra = extraDesc.trim().length > 0 && extraParsed > 0
  const extras = data.months[month]?.extras ?? []

  return (
    <section className="card p-5 sm:p-[26px]">
      <h3 className={sectionTitle}>Renda de {formatMonthLabel(month)}</h3>
      <p className={sectionHint}>
        O salário vale para este mês e os próximos. Meses já fechados guardam o valor da época.
      </p>

      <form
        onSubmit={(e) => {
          e.preventDefault()
          if (!canSave) return
          actions.saveSalary(parsed)
          setSaved(true)
        }}
      >
        <label className="field-label" htmlFor="salary">
          Salário (R$)
        </label>
        <div className="flex gap-2.5">
          <MoneyInput
            id="salary"
            value={value}
            onChange={setValue}
            placeholder="0,00"
            className="field flex-1 !py-[13px] text-[15px]"
          />
          <button
            type="submit"
            disabled={!canSave}
            className="press bg-money-in hover:bg-money-in/90 text-white rounded-[11px] px-[22px] py-[13px]
                       text-sm font-semibold whitespace-nowrap min-w-[96px]
                       disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-money-in"
          >
            {/* key swap re-runs the blur-in so the label change reads as one motion */}
            <span key={saved ? 'saved' : 'idle'} className="swap-in inline-block">
              {saved ? 'Salvo ✓' : 'Salvar'}
            </span>
          </button>
        </div>
      </form>

      <div className="mt-6">
        <div className="field-label">Rendas extras deste mês</div>
        {extras.length > 0 && (
          <div className="flex flex-col mb-2.5">
            {extras.map((e) => (
              <div key={e.id} className="flex items-center gap-3 py-2 border-b border-line-soft last:border-0">
                <span className="flex-1 text-sm truncate">{e.description}</span>
                <span className="text-sm font-semibold text-money-in tabular-nums">
                  +{formatCurrencyShort(e.amount)}
                </span>
                <button
                  type="button"
                  onClick={() => actions.removeExtraIncome(e.id)}
                  aria-label={`Remover ${e.description}`}
                  className="press text-ink-ghost hover:text-money-out text-lg leading-none px-1.5"
                >
                  ×
                </button>
              </div>
            ))}
          </div>
        )}
        <form
          onSubmit={(e) => {
            e.preventDefault()
            if (!canAddExtra) return
            actions.addExtraIncome(extraDesc.trim(), extraParsed)
            setExtraDesc('')
            setExtraAmount('')
          }}
          className="flex flex-col sm:flex-row gap-2"
        >
          <input
            value={extraDesc}
            onChange={(e) => setExtraDesc(e.target.value)}
            placeholder="Ex: 13º, freela, reembolso"
            aria-label="Descrição da renda extra"
            className="field sm:flex-[1.4]"
          />
          <MoneyInput
            value={extraAmount}
            onChange={setExtraAmount}
            placeholder="R$"
            aria-label="Valor da renda extra"
            className="field sm:flex-1"
          />
          <button type="submit" disabled={!canAddExtra} className={`${ghostButton} disabled:opacity-40`}>
            Adicionar
          </button>
        </form>
      </div>

      <div className="mt-6 px-[18px] py-4 bg-subtle rounded-xl flex justify-between items-center gap-3">
        <div>
          <div className="text-[12.5px] text-ink-muted">Saldo livre de {formatMonthLabel(month)}</div>
          <div className="text-xs text-ink-faint mt-0.5">Renda − despesas − investimentos</div>
        </div>
        <span
          className="font-display font-semibold text-[22px] tabular-nums"
          style={{ color: activeSummary.balance >= 0 ? 'rgb(var(--in))' : 'rgb(var(--out))' }}
        >
          {formatCurrencyShort(activeSummary.balance)}
        </span>
      </div>
    </section>
  )
}
