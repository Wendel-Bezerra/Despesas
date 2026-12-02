import { MoneyInput } from '../../components/MoneyInput'
import { INVESTMENT_TYPES, cdiMonthlyRate, daysInMonth } from '../../utils/investments'
import { formatMonthLabel, getTransactionMonth, type MonthKey } from '../../utils/months'
import { formatRate2 } from '../../utils/format'
import type { Goal } from '../../types'
import type { InvestmentFormState } from './useInvestmentForm'

interface Props {
  form: InvestmentFormState
  goals: Goal[]
  activeMonth: MonthKey
  /* settings.cdiAnnual — CDI in % per year, typed by the user */
  cdiAnnual?: number
}

/* "Novo investimento" / "Editar investimento". */
export function InvestmentForm({ form, goals, activeMonth, cdiAnnual }: Props) {
  const {
    editing,
    name,
    setName,
    type,
    setType,
    amount,
    setAmount,
    rate,
    setRate,
    rateMode,
    setRateMode,
    goalId,
    setGoalId,
    date,
    setDate,
    canSubmit,
    validRate,
    formRate,
    resetForm,
    submit,
  } = form
  const cdiMissing = !(cdiAnnual && cdiAnnual > 0)

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        submit()
      }}
      onKeyDown={(e) => e.key === 'Escape' && editing && resetForm()}
      className="card p-5 sm:p-6"
    >
      <div className="flex items-baseline justify-between mb-1">
        <h3 className="card-title">{editing ? 'Editar investimento' : 'Novo investimento'}</h3>
        {editing && (
          <button
            type="button"
            onClick={resetForm}
            className="press text-[12.5px] font-semibold text-ink-muted hover:text-ink"
          >
            Cancelar
          </button>
        )}
      </div>
      <p className="text-[12.5px] text-ink-faint mb-4 capitalize">
        {editing
          ? `Aplicado em ${formatMonthLabel(getTransactionMonth(editing))}`
          : `Sai do salário de ${formatMonthLabel(activeMonth)}`}
      </p>

      <div className="flex flex-col sm:flex-row gap-2.5">
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Nome do projeto"
          className="field sm:flex-[1.4] focus:border-money-invest"
        />
        <select
          value={type}
          onChange={(e) => setType(e.target.value)}
          className="field sm:flex-1 cursor-pointer text-[13.5px]"
        >
          {INVESTMENT_TYPES.map((t) => (
            <option key={t} value={t}>
              {t}
            </option>
          ))}
        </select>
      </div>

      <div className="flex flex-col sm:flex-row gap-2.5 mt-[11px]">
        <MoneyInput
          value={amount}
          onChange={setAmount}
          placeholder="Valor aplicado (R$)"
          aria-label="Valor aplicado"
          className="field sm:flex-[1.4] focus:border-money-invest"
        />
        <input
          type="text"
          inputMode="decimal"
          value={rate}
          onChange={(e) => setRate(e.target.value.replace(/[^\d.,]/g, ''))}
          placeholder={rateMode === 'cdi' ? '% do CDI (ex.: 102)' : '% ao mês'}
          aria-label={
            rateMode === 'cdi' ? 'Rendimento em % do CDI' : 'Rendimento esperado em % ao mês'
          }
          className="field sm:flex-1 focus:border-money-invest"
        />
      </div>

      <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 mt-[11px]">
        <div
          role="group"
          aria-label="Como o investimento rende"
          className="inline-flex p-[3px] rounded-[10px] bg-subtle flex-none"
        >
          {(
            [
              ['rate', '% ao mês'],
              ['cdi', '% do CDI'],
            ] as const
          ).map(([m, label]) => (
            <button
              key={m}
              type="button"
              aria-pressed={rateMode === m}
              onClick={() => {
                /* 1 (% ao mês) and 100 (% do CDI) are different scales — don't carry it over. */
                if (rateMode !== m) setRate('')
                setRateMode(m)
              }}
              className={`press rounded-[8px] px-3 py-1.5 text-[12px] font-semibold transition-colors duration-150 ${
                rateMode === m ? 'bg-surface text-ink shadow-sm' : 'text-ink-muted hover:text-ink'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
        {rateMode === 'cdi' && (
          <span
            className={`text-[12px] ${cdiMissing ? 'text-money-out font-semibold' : 'text-ink-faint'}`}
          >
            {cdiMissing
              ? 'Informe o CDI atual acima para render.'
              : validRate > 0
                ? `≈ ${formatRate2(formRate)} ao mês com o CDI de hoje`
                : `100% do CDI ≈ ${formatRate2(cdiMonthlyRate(cdiAnnual))} ao mês`}
          </span>
        )}
      </div>

      <label className="flex items-center gap-2.5 mt-[11px] text-[13px] text-ink-muted">
        <span className="flex-none">Data da aplicação</span>
        <input
          type="date"
          value={date}
          min={`${editing ? getTransactionMonth(editing) : activeMonth}-01`}
          max={`${editing ? getTransactionMonth(editing) : activeMonth}-${daysInMonth(
            editing ? getTransactionMonth(editing) : activeMonth,
          )}`}
          onChange={(e) => e.target.value && setDate(e.target.value)}
          className="field flex-1 focus:border-money-invest"
        />
      </label>
      {formRate > 0 && (
        <p className="text-[12px] text-ink-faint mt-1.5">
          Rende proporcional aos dias: {daysInMonth(date.slice(0, 7)) - Number(date.slice(8, 10)) + 1} de{' '}
          {daysInMonth(date.slice(0, 7))} dias neste mês, e o mês cheio a partir do próximo.
        </p>
      )}

      {goals.length > 0 && (
        <select
          value={goalId}
          onChange={(e) => setGoalId(e.target.value)}
          aria-label="Meta"
          className="field mt-[11px] cursor-pointer text-[13.5px]"
        >
          <option value="">Sem meta</option>
          {goals.map((g) => (
            <option key={g.id} value={g.id}>
              Guardar para: {g.name}
            </option>
          ))}
        </select>
      )}

      <button
        type="submit"
        disabled={!canSubmit}
        className="press w-full mt-4 bg-money-invest hover:bg-money-invest/90 text-white rounded-[11px]
                   py-[13px] text-sm font-semibold
                   disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-money-invest"
      >
        {editing ? 'Salvar alteração' : 'Adicionar à carteira'}
      </button>
    </form>
  )
}
