import { useEffect, useMemo, useState } from 'react'
import { Donut } from '../components/Donut'
import { StatCard } from '../components/StatCard'
import { EmptyState } from '../components/EmptyState'
import { ExportButton } from '../components/ExportButton'
import { MoneyInput } from '../components/MoneyInput'
import { InvestmentRow } from '../components/InvestmentRow'
import { PatrimonyChart } from '../components/PatrimonyChart'
import { Simulator } from '../components/Simulator'
import type { Actions } from '../data/actions'
import { formatMoneyInput, parseMoney } from '../utils/money'
import {
  INVESTMENT_TYPES,
  cdiMonthlyRate,
  daysInMonth,
  effectiveRate,
  investmentColor,
  isCdiLinked,
  needsCdi,
  nextYield,
} from '../utils/investments'
import { patrimonyHistory } from '../utils/projection'
import { getTotalValue, getWithdrawnTotal, getYieldTotal, sumTotalValue } from '../utils/totals'
import {
  formatMonthLabel,
  formatMonthShort,
  getTransactionMonth,
  type MonthKey,
} from '../utils/months'
import { formatCurrency, formatCurrencyShort, formatPercent } from '../utils/format'
import type { Goal, Transaction } from '../types'

/* 'rate': fixed % per month. 'cdi': a % of the CDI kept in settings. */
type RateMode = 'rate' | 'cdi'

const decimalInput = (n?: number): string => (n ? String(n).replace('.', ',') : '')
const rate2 = (rate: number): string =>
  `${rate.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}%`

const pad = (n: number) => String(n).padStart(2, '0')
/* 'YYYY-MM-DD' in local time */
const toDateInput = (d: Date): string => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`

/* Today, kept inside the open month — that's the month whose salary pays for it. */
const defaultDate = (month: MonthKey): string => {
  const today = toDateInput(new Date())
  if (today.startsWith(month)) return today
  return today < month ? `${month}-01` : `${month}-${pad(daysInMonth(month))}`
}

interface Props {
  /* Everything applied up to and including the selected month — the carteira carries over. */
  investments: Transaction[]
  investedThisMonth: number
  goals: Goal[]
  selectedMonth: MonthKey
  activeMonth: MonthKey
  isMonthOpen: boolean
  /* settings.cdiAnnual — CDI in % per year, typed by the user */
  cdiAnnual?: number
  actions: Actions
  onGoToActiveMonth: () => void
}

export function InvestmentsView({
  investments,
  investedThisMonth,
  goals,
  selectedMonth,
  activeMonth,
  isMonthOpen,
  cdiAnnual,
  actions,
  onGoToActiveMonth,
}: Props) {
  const [editing, setEditing] = useState<Transaction | null>(null)
  const [name, setName] = useState('')
  const [type, setType] = useState<string>(INVESTMENT_TYPES[0])
  const [amount, setAmount] = useState('')
  const [rate, setRate] = useState('')
  const [rateMode, setRateMode] = useState<RateMode>('rate')
  const [cdiText, setCdiText] = useState(() => decimalInput(cdiAnnual))
  const [goalId, setGoalId] = useState('')
  const [date, setDate] = useState(() => defaultDate(activeMonth))
  const goalNames = useMemo(() => new Map(goals.map((g) => [g.id, g.name])), [goals])

  /* Principal + rendimentos recebidos — o que a carteira vale hoje. */
  const totalInvested = useMemo(() => sumTotalValue(investments), [investments])
  /* `investments` stops at the selected month, so the chart does too. */
  const history = useMemo(
    () => patrimonyHistory(investments, selectedMonth),
    [investments, selectedMonth],
  )
  const projected = useMemo(
    () => investments.reduce((s, i) => s + nextYield(i, activeMonth, cdiAnnual), 0),
    [investments, activeMonth, cdiAnnual],
  )
  const realised = useMemo(
    () => investments.reduce((s, i) => s + getYieldTotal(i), 0),
    [investments],
  )
  const withdrawnTotal = useMemo(
    () => investments.reduce((s, i) => s + getWithdrawnTotal(i), 0),
    [investments],
  )

  const parsedAmount = parseMoney(amount)
  const parsedRate = parseMoney(rate)
  const canSubmit = name.trim().length > 0 && parsedAmount > 0
  const validRate = Number.isFinite(parsedRate) && parsedRate > 0 ? parsedRate : 0
  /* What the form would earn per month, in % — fixed, or its share of the CDI. */
  const formRate = effectiveRate(
    rateMode === 'cdi' ? { cdiPercent: validRate } : { rate: validRate },
    cdiAnnual,
  )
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

  useEffect(() => {
    if (editing && !investments.some((i) => i.id === editing.id)) setEditing(null)
  }, [investments, editing])

  const resetForm = () => {
    setEditing(null)
    setName('')
    setAmount('')
    setRate('')
    setRateMode('rate')
    setGoalId('')
    setDate(defaultDate(activeMonth))
  }

  const startEdit = (t: Transaction) => {
    setEditing(t)
    setName(t.description ?? '')
    setType(t.type)
    setAmount(formatMoneyInput(t.amount))
    setRateMode(isCdiLinked(t) ? 'cdi' : 'rate')
    setRate(decimalInput(isCdiLinked(t) ? t.cdiPercent : t.rate))
    setGoalId(t.goalId ?? '')
    setDate(toDateInput(new Date(t.createdAt)))
  }

  const submit = () => {
    if (!canSubmit) return
    const fields = {
      type,
      description: name.trim(),
      amount: parsedAmount,
      /* Either a fixed rate or a % of the CDI, never both. */
      rate: rateMode === 'rate' ? validRate : 0,
      cdiPercent: rateMode === 'cdi' && validRate > 0 ? validRate : undefined,
      goalId: goalId || undefined,
      createdAt: new Date(`${date}T12:00:00`).toISOString(),
    }
    if (editing) {
      actions.updateTransaction({ ...editing, ...fields })
    } else {
      actions.addTransaction({
        id: crypto.randomUUID(),
        kind: 'investment',
        ...fields,
      })
    }
    resetForm()
  }

  return (
    <div className="flex flex-col gap-4 sm:gap-[22px] max-w-[1120px] stagger">
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard
          label="Saldo investido"
          value={formatCurrencyShort(totalInvested)}
          amount={totalInvested}
          sub={`aplicado + rendimentos, até ${formatMonthLabel(selectedMonth)}`}
          valueColor='rgb(var(--invest))'
          tag="acumulado"
          tagColor='rgb(var(--invest))'
          tagBg='rgb(var(--invest-soft))'
        />
        <StatCard
          label={`Aplicado em ${formatMonthShort(selectedMonth)}`}
          value={formatCurrencyShort(investedThisMonth)}
          amount={investedThisMonth}
          sub="descontado do salário do mês"
          valueColor='rgb(var(--ink))'
        />
        <StatCard
          label="Rende na virada do mês"
          value={formatCurrency(projected)}
          amount={projected}
          format={formatCurrency}
          sub={`entra sozinho ao fechar ${formatMonthShort(activeMonth)}`}
          valueColor='rgb(var(--in))'
        />
        <StatCard
          label="Rendimentos recebidos"
          value={formatCurrency(realised)}
          amount={realised}
          format={formatCurrency}
          sub={
            withdrawnTotal > 0
              ? `somados ao saldo · ${formatCurrencyShort(withdrawnTotal)} resgatados`
              : 'creditados ao fechar cada mês'
          }
          valueColor='rgb(var(--ink))'
        />
      </div>

      <PatrimonyChart history={history} />

      <div className="grid grid-cols-1 lg:grid-cols-[1fr_1.2fr] gap-4 items-start">
        <div className="card p-5 sm:p-6">
          <h3 className="card-title mb-1">Distribuição da carteira</h3>
          <p className="text-[12.5px] text-ink-faint mb-4">% investido em cada projeto</p>

          {investments.length === 0 ? (
            <EmptyState
              title="Carteira vazia"
              subtitle="Adicione um investimento para ver a distribuição."
            />
          ) : (
            <>
              <div className="mx-auto w-fit">
                <Donut
                  slices={investments.map((i) => ({
                    value: getTotalValue(i),
                    color: investmentColor(i.type),
                  }))}
                  size={190}
                  inset={28}
                  caption="Saldo investido"
                  value={formatCurrencyShort(totalInvested)}
                  valueColor='rgb(var(--invest))'
                />
              </div>

              <div className="flex flex-col gap-2.5 mt-[22px]">
                {investments.map((i) => (
                  <div key={i.id} className="flex items-center gap-2.5">
                    <span
                      className="w-2.5 h-2.5 rounded-[3px] flex-none"
                      style={{ background: investmentColor(i.type) }}
                    />
                    <span className="flex-1 text-[13.5px] truncate">
                      {i.description || i.type}
                    </span>
                    <span className="text-[13px] text-ink-muted">
                      {formatPercent(
                        totalInvested > 0 ? (getTotalValue(i) / totalInvested) * 100 : 0,
                      )}
                    </span>
                    <span className="text-[13.5px] font-semibold min-w-[82px] text-right">
                      {formatCurrencyShort(getTotalValue(i))}
                    </span>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>

        <div className="flex flex-col gap-4">
          {/* Outside the form on purpose: reachable even when the selected month is closed. */}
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
                  ≈ {rate2(cdiMonthlyRate(cdiAnnual))} ao mês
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

          {!isMonthOpen && !editing ? (
            <div className="card p-5 sm:p-6">
              <h3 className="card-title">Mês fechado</h3>
              <p className="text-[13.5px] text-ink-muted mt-1.5 capitalize">
                {formatMonthLabel(selectedMonth)} já foi fechado.
              </p>
              <p className="text-[13px] text-ink-faint mt-3">
                Novos aportes saem do salário do mês aberto. Você ainda pode consultar a carteira
                acumulada até aqui.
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
          ) : (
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
                  rateMode === 'cdi'
                    ? 'Rendimento em % do CDI'
                    : 'Rendimento esperado em % ao mês'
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
                      rateMode === m
                        ? 'bg-surface text-ink shadow-sm'
                        : 'text-ink-muted hover:text-ink'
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
                      ? `≈ ${rate2(formRate)} ao mês com o CDI de hoje`
                      : `100% do CDI ≈ ${rate2(cdiMonthlyRate(cdiAnnual))} ao mês`}
                </span>
              )}
            </div>

            <label className="flex items-center gap-2.5 mt-[11px] text-[13px] text-ink-muted">
              <span className="flex-none">Data da aplicação</span>
              <input
                type="date"
                value={date}
                min={`${editing ? getTransactionMonth(editing) : activeMonth}-01`}
                max={`${editing ? getTransactionMonth(editing) : activeMonth}-${pad(
                  daysInMonth(editing ? getTransactionMonth(editing) : activeMonth),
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
          )}

          <div className="card px-5 sm:px-6 pt-2 pb-3">
            <div className="flex flex-wrap items-center justify-between gap-2 py-4 border-b border-line-soft">
              <h3 className="card-title">Carteira acumulada</h3>
              <ExportButton items={investments} filenamePrefix="investimentos" />
            </div>

            {investments.length === 0 ? (
              <EmptyState
                title="Nenhum investimento registrado"
                subtitle={
                  isMonthOpen
                    ? 'Use o formulário acima para adicionar o primeiro.'
                    : 'Nada aplicado até este mês.'
                }
              />
            ) : (
              /* Own wrapper so the card header is not counted in the stagger. */
              <div className="stagger-rows">
                {investments.map((i) => (
                  <InvestmentRow
                    key={i.id}
                    item={i}
                    month={activeMonth}
                    cdiAnnual={cdiAnnual}
                    goalName={i.goalId ? goalNames.get(i.goalId) : undefined}
                    actions={actions}
                    onEdit={startEdit}
                  />
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      <Simulator
        currentTotal={totalInvested}
        defaultMonthly={investedThisMonth}
        investments={investments}
        goals={goals}
        activeMonth={activeMonth}
      />
    </div>
  )
}
