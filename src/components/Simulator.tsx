import { useEffect, useMemo, useState } from 'react'
import { MoneyInput } from './MoneyInput'
import { StackedAreaChart, type AreaPoint } from './PatrimonyChart'
import { formatCurrency, formatCurrencyShort } from '../utils/format'
import { formatMoneyInput, parseMoney } from '../utils/money'
import { formatMonthLabel, shiftMonthKey, type MonthKey } from '../utils/months'
import { MAX_SIMULATION_MONTHS, monthsToReach, simulate } from '../utils/projection'
import { getTotalValue } from '../utils/totals'
import type { Goal, Transaction } from '../types'

interface Props {
  /* Current invested total — the default "Valor inicial" */
  currentTotal: number
  /* What was applied this month — a starting guess for "Aporte mensal" */
  defaultMonthly: number
  investments: Transaction[]
  goals: Goal[]
  activeMonth: MonthKey
}

const num = (raw: string): number => {
  const n = parseMoney(raw)
  return Number.isFinite(n) && n > 0 ? n : 0
}

const monthsText = (n: number): string => (n === 1 ? '1 mês' : `${n} meses`)

/* '1 ano e 3 meses' — long horizons read better in years. */
const durationText = (n: number): string => {
  if (n < 12) return monthsText(n)
  const years = Math.floor(n / 12)
  const rest = n % 12
  const y = years === 1 ? '1 ano' : `${years} anos`
  return rest ? `${y} e ${monthsText(rest)}` : y
}

/* "E se…": nothing here is saved, it only projects the app's own compounding rule forward. */
export function Simulator({ currentTotal, defaultMonthly, investments, goals, activeMonth }: Props) {
  const [initial, setInitial] = useState(() => formatMoneyInput(currentTotal))
  const [initialTouched, setInitialTouched] = useState(false)
  const [monthly, setMonthly] = useState(() =>
    defaultMonthly > 0 ? formatMoneyInput(defaultMonthly) : '',
  )
  const [rate, setRate] = useState('1')
  const [months, setMonths] = useState('12')

  /* Data arrives after the first render (Firestore), so follow the total until the user types. */
  useEffect(() => {
    if (!initialTouched) setInitial(formatMoneyInput(currentTotal))
  }, [currentTotal, initialTouched])

  const input = {
    initial: num(initial),
    monthly: num(monthly),
    rate: num(rate),
    months: Math.min(MAX_SIMULATION_MONTHS, Math.max(0, Math.floor(Number(months) || 0))),
  }
  const { initial: pInitial, monthly: pMonthly, rate: pRate, months: pMonths } = input

  const curve = useMemo(
    () => simulate({ initial: pInitial, monthly: pMonthly, rate: pRate, months: pMonths }),
    [pInitial, pMonthly, pRate, pMonths],
  )
  const end = curve[curve.length - 1]

  const points = useMemo<AreaPoint[]>(
    () =>
      curve.map((p) => ({
        label: p.month === 0 ? 'Hoje' : `${p.month}m`,
        title: p.month === 0 ? 'Hoje' : `Mês ${p.month}`,
        base: p.contributed,
        extra: p.interest,
      })),
    [curve],
  )

  /* Unfinished goals with a target. Emergency goals use their stored target here. */
  const goalRows = useMemo(
    () =>
      goals
        .filter((g) => g.target > 0)
        .map((g) => {
          const saved = investments
            .filter((t) => t.goalId === g.id)
            .reduce((s, t) => s + getTotalValue(t), 0)
          return { goal: g, saved, n: monthsToReach(g.target, saved, pMonthly, pRate) }
        })
        .filter((r) => r.saved < r.goal.target),
    [goals, investments, pMonthly, pRate],
  )

  return (
    <div className="card p-5 sm:p-6">
      <h3 className="card-title mb-1">Simulador</h3>
      <p className="text-[12.5px] text-ink-faint mb-4">
        Quanto a carteira vira com aportes e juros compostos. Nada aqui é salvo.
      </p>

      <div className="grid grid-cols-1 lg:grid-cols-[1fr_1.4fr] gap-5 lg:gap-7 items-start">
        <div>
          <div className="grid grid-cols-2 gap-x-2.5 gap-y-3">
            <div>
              <label className="field-label" htmlFor="sim-initial">
                Valor inicial
              </label>
              <MoneyInput
                id="sim-initial"
                value={initial}
                onChange={(v) => {
                  setInitialTouched(true)
                  setInitial(v)
                }}
                placeholder="0,00"
                className="field w-full focus:border-money-invest"
              />
            </div>
            <div>
              <label className="field-label" htmlFor="sim-monthly">
                Aporte mensal
              </label>
              <MoneyInput
                id="sim-monthly"
                value={monthly}
                onChange={setMonthly}
                placeholder="0,00"
                className="field w-full focus:border-money-invest"
              />
            </div>
            <div>
              <label className="field-label" htmlFor="sim-rate">
                Taxa % ao mês
              </label>
              <input
                id="sim-rate"
                type="text"
                inputMode="decimal"
                autoComplete="off"
                value={rate}
                onChange={(e) => setRate(e.target.value.replace(/[^\d.,]/g, ''))}
                placeholder="1"
                className="field w-full tabular-nums focus:border-money-invest"
              />
            </div>
            <div>
              <label className="field-label" htmlFor="sim-months">
                Meses
              </label>
              <input
                id="sim-months"
                type="text"
                inputMode="numeric"
                autoComplete="off"
                value={months}
                onChange={(e) => setMonths(e.target.value.replace(/\D/g, '').slice(0, 3))}
                placeholder="12"
                className="field w-full tabular-nums focus:border-money-invest"
              />
            </div>
          </div>
          <p className="text-[12px] text-ink-faint mt-2.5">
            A taxa entra na virada de cada mês sobre o que estiver aplicado. O valor inicial é o
            aporte do 1º mês; o aporte mensal entra a partir do 2º.
          </p>
          {initialTouched && Math.abs(pInitial - currentTotal) >= 0.01 && (
            <button
              type="button"
              onClick={() => setInitialTouched(false)}
              className="press mt-2 text-[12.5px] font-semibold text-money-invest"
            >
              Usar o saldo investido ({formatCurrencyShort(currentTotal)})
            </button>
          )}
        </div>

        <div className="min-w-0">
          {pMonths < 1 ? (
            <p className="text-[13px] text-ink-muted py-6 text-center">
              Informe por quantos meses simular.
            </p>
          ) : (
            <>
              <dl className="grid grid-cols-1 sm:grid-cols-3 gap-x-4 gap-y-2 mb-4" aria-live="polite">
                <Result label={`Valor final em ${durationText(pMonths)}`} value={end.value} strong />
                <Result label="Total aportado" value={end.contributed} />
                <Result label="Total de juros" value={end.interest} positive />
              </dl>
              <StackedAreaChart
                points={points}
                baseName="Aportado"
                extraName="Juros"
                totalName="Valor"
                rowName="Mês"
                height={170}
                ariaLabel={`Simulação de ${durationText(pMonths)}: de ${formatCurrency(
                  pInitial,
                )} para ${formatCurrency(end.value)}, com ${formatCurrency(
                  end.contributed,
                )} aportados e ${formatCurrency(end.interest)} de juros.`}
              />
            </>
          )}
        </div>
      </div>

      {goalRows.length > 0 && (
        <div className="mt-5 pt-4 border-t border-line-soft">
          <h4 className="text-[13.5px] font-semibold">Suas metas nesse ritmo</h4>
          <p className="text-[12px] text-ink-faint mt-0.5 mb-2.5">
            Se todo o aporte mensal for para a meta, rendendo a taxa acima sobre o que ela já tem.
          </p>
          <ul className="flex flex-col gap-2">
            {goalRows.map(({ goal, saved, n }) => (
              <li key={goal.id} className="flex items-baseline justify-between gap-3 text-[13.5px]">
                <span className="min-w-0">
                  <span className="block truncate">{goal.name}</span>
                  <span className="block text-[12px] text-ink-faint">
                    faltam {formatCurrencyShort(goal.target - saved)} de{' '}
                    {formatCurrencyShort(goal.target)}
                  </span>
                </span>
                {n === null ? (
                  <span className="flex-none text-right text-[12.5px] text-ink-muted">
                    não chega nesse ritmo
                  </span>
                ) : (
                  <span className="flex-none text-right">
                    <span className="block font-semibold tabular-nums">em {durationText(n)}</span>
                    <span className="block text-[12px] text-ink-faint capitalize">
                      {formatMonthLabel(shiftMonthKey(activeMonth, n))}
                    </span>
                  </span>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}

function Result({
  label,
  value,
  strong,
  positive,
}: {
  label: string
  value: number
  strong?: boolean
  positive?: boolean
}) {
  return (
    <div className="flex sm:block items-baseline justify-between gap-3 min-w-0">
      <dt className="text-[12px] text-ink-muted">{label}</dt>
      <dd
        className={`stat-value truncate ${strong ? 'text-[19px] sm:text-[21px]' : 'text-[16px] sm:text-[17px]'} ${
          positive ? 'text-money-in' : strong ? 'text-money-invest' : 'text-ink'
        }`}
      >
        {formatCurrency(value)}
      </dd>
    </div>
  )
}
