import { useEffect, useMemo, useState } from 'react'
import { Donut } from '../components/Donut'
import { StatCard } from '../components/StatCard'
import { EmptyState } from '../components/EmptyState'
import { ExportButton } from '../components/ExportButton'
import { MoneyInput } from '../components/MoneyInput'
import { YieldInput } from '../components/YieldInput'
import type { Actions } from '../data/actions'
import { formatMoneyInput, parseMoney } from '../utils/money'
import { INVESTMENT_TYPES, investmentColor, monthlyReturn } from '../utils/investments'
import { getTotalValue, getYieldTotal, sumTotalValue } from '../utils/totals'
import {
  formatMonthLabel,
  formatMonthShort,
  getTransactionMonth,
  type MonthKey,
} from '../utils/months'
import {
  formatCurrency,
  formatCurrencyShort,
  formatPercent,
  formatRate,
} from '../utils/format'
import type { Transaction } from '../types'

interface Props {
  /* Everything applied up to and including the selected month — the carteira carries over. */
  investments: Transaction[]
  investedThisMonth: number
  selectedMonth: MonthKey
  activeMonth: MonthKey
  isMonthOpen: boolean
  actions: Actions
  onGoToActiveMonth: () => void
}

export function InvestmentsView({
  investments,
  investedThisMonth,
  selectedMonth,
  activeMonth,
  isMonthOpen,
  actions,
  onGoToActiveMonth,
}: Props) {
  const [editing, setEditing] = useState<Transaction | null>(null)
  const [name, setName] = useState('')
  const [type, setType] = useState<string>(INVESTMENT_TYPES[0])
  const [amount, setAmount] = useState('')
  const [rate, setRate] = useState('')

  /* Principal + rendimentos recebidos — o que a carteira vale hoje. */
  const totalInvested = useMemo(() => sumTotalValue(investments), [investments])
  const projected = useMemo(
    () => investments.reduce((s, i) => s + monthlyReturn(i.amount, i.rate), 0),
    [investments],
  )
  const realised = useMemo(
    () => investments.reduce((s, i) => s + getYieldTotal(i), 0),
    [investments],
  )

  const parsedAmount = parseMoney(amount)
  const parsedRate = parseMoney(rate)
  const canSubmit = name.trim().length > 0 && parsedAmount > 0

  useEffect(() => {
    if (editing && !investments.some((i) => i.id === editing.id)) setEditing(null)
  }, [investments, editing])

  const resetForm = () => {
    setEditing(null)
    setName('')
    setAmount('')
    setRate('')
  }

  const startEdit = (t: Transaction) => {
    setEditing(t)
    setName(t.description ?? '')
    setType(t.type)
    setAmount(formatMoneyInput(t.amount))
    setRate(t.rate ? String(t.rate).replace('.', ',') : '')
  }

  const submit = () => {
    if (!canSubmit) return
    const fields = {
      type,
      description: name.trim(),
      amount: parsedAmount,
      rate: Number.isFinite(parsedRate) ? parsedRate : 0,
    }
    if (editing) {
      actions.updateTransaction({ ...editing, ...fields })
    } else {
      actions.addTransaction({
        id: crypto.randomUUID(),
        kind: 'investment',
        createdAt: new Date().toISOString(),
        ...fields,
      })
    }
    resetForm()
  }

  return (
    <div className="flex flex-col gap-4 sm:gap-[22px] max-w-[1120px] animate-fade-up">
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard
          label="Saldo investido"
          value={formatCurrencyShort(totalInvested)}
          sub={`aplicado + rendimentos, até ${formatMonthLabel(selectedMonth)}`}
          valueColor="#4f7ce6"
          tag="acumulado"
          tagColor="#4f7ce6"
          tagBg="#eaf0fc"
        />
        <StatCard
          label={`Aplicado em ${formatMonthShort(selectedMonth)}`}
          value={formatCurrencyShort(investedThisMonth)}
          sub="descontado do salário do mês"
          valueColor="#1b1e24"
        />
        <StatCard
          label="Rendimento estimado"
          value={formatCurrency(projected)}
          sub="por mês, pela taxa informada"
          valueColor="#1f9d5f"
        />
        <StatCard
          label="Rendimentos recebidos"
          value={formatCurrency(realised)}
          sub="já somados ao saldo investido"
          valueColor="#1b1e24"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[1fr_1.2fr] gap-4 items-start">
        <div className="card p-5 sm:p-6">
          <h3 className="card-title mb-1">Distribuição da carteira</h3>
          <p className="text-[12.5px] text-[#8a8f99] mb-4">% investido em cada projeto</p>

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
                  valueColor="#4f7ce6"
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
          {!isMonthOpen && !editing ? (
            <div className="card p-5 sm:p-6">
              <h3 className="card-title">Mês fechado</h3>
              <p className="text-[13.5px] text-[#797e88] mt-1.5 capitalize">
                {formatMonthLabel(selectedMonth)} já foi fechado.
              </p>
              <p className="text-[13px] text-ink-faint mt-3">
                Novos aportes saem do salário do mês aberto. Você ainda pode consultar a carteira
                acumulada até aqui.
              </p>
              <button
                type="button"
                onClick={onGoToActiveMonth}
                className="press w-full mt-5 bg-night hover:bg-black text-white rounded-[11px] py-[13px]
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
            <p className="text-[12.5px] text-[#8a8f99] mb-4 capitalize">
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
                placeholder="% ao mês"
                aria-label="Rendimento esperado em % ao mês"
                className="field sm:flex-1 focus:border-money-invest"
              />
            </div>

            <button
              type="submit"
              disabled={!canSubmit}
              className="press w-full mt-4 bg-money-invest hover:bg-[#3f6fd6] text-white rounded-[11px]
                         py-[13px] text-sm font-semibold
                         disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-money-invest"
            >
              {editing ? 'Salvar alteração' : 'Adicionar à carteira'}
            </button>
          </form>
          )}

          <div className="card px-5 sm:px-6 pt-2 pb-3">
            <div className="flex flex-wrap items-center justify-between gap-2 py-4 border-b border-[#f1f0ea]">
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
              investments.map((i) => {
                const yields = getYieldTotal(i)
                const monthly = monthlyReturn(i.amount, i.rate)
                return (
                  <div
                    key={i.id}
                    className="group flex items-center gap-[13px] py-3.5 border-b border-line-soft last:border-0"
                  >
                    <span
                      className="w-[38px] h-2.5 rounded-[5px] flex-none"
                      style={{ background: investmentColor(i.type) }}
                    />
                    <button
                      type="button"
                      onClick={() => startEdit(i)}
                      title="Editar"
                      className="flex-1 min-w-0 text-left"
                    >
                      <div className="text-sm font-medium truncate">
                        {i.description || i.type}
                      </div>
                      <div className="text-xs text-ink-faint mt-0.5">
                        {i.type}
                        {` · ${formatMonthShort(getTransactionMonth(i))}`}
                        {i.rate ? ` · ${formatRate(i.rate)} ao mês` : ''}
                        {yields > 0 ? ` · ${formatCurrency(yields)} recebidos` : ''}
                      </div>
                    </button>
                    <div className="flex flex-col items-end gap-0.5 text-right">
                      {/* Valor atual: aplicado + rendimentos recebidos. */}
                      <div className="font-display font-semibold text-[14.5px]">
                        {formatCurrencyShort(getTotalValue(i))}
                      </div>
                      {monthly > 0 && (
                        <span className="text-xs text-money-in font-semibold">
                          +{formatCurrency(monthly)}/mês
                        </span>
                      )}
                      <YieldInput onAdd={(v) => actions.addYield(i.id, v)} />
                    </div>
                    <button
                      type="button"
                      onClick={() => actions.removeTransaction(i.id)}
                      title="Remover"
                      aria-label={`Remover ${i.description || i.type}`}
                      /* Always visible on touch — there is no hover to reveal it. */
                      className="press text-[#c4c3bc] hover:text-money-out text-xl leading-none px-2 py-1 -mr-1
                                 lg:opacity-0 lg:group-hover:opacity-100 focus:opacity-100"
                    >
                      ×
                    </button>
                  </div>
                )
              })
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
