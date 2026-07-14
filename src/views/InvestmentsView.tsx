import { useMemo, useState } from 'react'
import { Donut } from '../components/Donut'
import { StatCard } from '../components/StatCard'
import { EmptyState } from '../components/EmptyState'
import { ExportButton } from '../components/ExportButton'
import { YieldInput } from '../components/YieldInput'
import { INVESTMENT_TYPES, investmentColor, monthlyReturn } from '../utils/investments'
import { getYieldTotal } from '../utils/totals'
import {
  formatCurrency,
  formatCurrencyShort,
  formatPercent,
  formatRate,
} from '../utils/format'
import type { Transaction } from '../types'

interface Props {
  investments: Transaction[]
  onAdd: (investment: Transaction) => void
  onRemove: (id: string) => void
  onAddYield: (id: string, amount: number) => void
}

export function InvestmentsView({ investments, onAdd, onRemove, onAddYield }: Props) {
  const [name, setName] = useState('')
  const [type, setType] = useState<string>(INVESTMENT_TYPES[0])
  const [amount, setAmount] = useState('')
  const [rate, setRate] = useState('')

  const totalInvested = useMemo(
    () => investments.reduce((s, i) => s + i.amount, 0),
    [investments],
  )
  const projected = useMemo(
    () => investments.reduce((s, i) => s + monthlyReturn(i.amount, i.rate), 0),
    [investments],
  )
  const realised = useMemo(
    () => investments.reduce((s, i) => s + getYieldTotal(i), 0),
    [investments],
  )

  const parsedAmount = Number.parseFloat(amount.replace(',', '.'))
  const parsedRate = Number.parseFloat(rate.replace(',', '.'))
  const canSubmit = name.trim().length > 0 && parsedAmount > 0

  const submit = () => {
    if (!canSubmit) return
    onAdd({
      id: crypto.randomUUID(),
      kind: 'investment',
      type,
      description: name.trim(),
      amount: parsedAmount,
      rate: Number.isFinite(parsedRate) ? parsedRate : 0,
      createdAt: new Date().toISOString(),
    })
    setName('')
    setAmount('')
    setRate('')
  }

  return (
    <div className="flex flex-col gap-[22px] max-w-[1120px] animate-fade-up">
      <div className="grid grid-cols-3 gap-4">
        <StatCard
          label="Total investido"
          value={formatCurrencyShort(totalInvested)}
          sub={`${investments.length} ${investments.length === 1 ? 'projeto' : 'projetos'}`}
          valueColor="#4f7ce6"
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
          sub="lançados por você"
          valueColor="#1b1e24"
        />
      </div>

      <div className="grid grid-cols-[1fr_1.2fr] gap-4 items-start">
        <div className="card p-6">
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
                    value: i.amount,
                    color: investmentColor(i.type),
                  }))}
                  size={190}
                  inset={28}
                  caption="Total investido"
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
                      {formatPercent(totalInvested > 0 ? (i.amount / totalInvested) * 100 : 0)}
                    </span>
                    <span className="text-[13.5px] font-semibold min-w-[82px] text-right">
                      {formatCurrencyShort(i.amount)}
                    </span>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>

        <div className="flex flex-col gap-4">
          <form
            onSubmit={(e) => {
              e.preventDefault()
              submit()
            }}
            className="card p-6"
          >
            <h3 className="card-title mb-4">Novo investimento</h3>

            <div className="flex gap-2.5">
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Nome do projeto"
                className="field flex-[1.4] focus:border-money-invest"
              />
              <select
                value={type}
                onChange={(e) => setType(e.target.value)}
                className="field flex-1 cursor-pointer text-[13.5px]"
              >
                {INVESTMENT_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex gap-2.5 mt-[11px]">
              <input
                type="number"
                step="0.01"
                min="0"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="Valor aplicado (R$)"
                className="field flex-[1.4] focus:border-money-invest"
              />
              <input
                type="number"
                step="0.1"
                min="0"
                value={rate}
                onChange={(e) => setRate(e.target.value)}
                placeholder="% ao mês"
                className="field flex-1 focus:border-money-invest"
              />
            </div>

            <button
              type="submit"
              disabled={!canSubmit}
              className="w-full mt-4 bg-money-invest hover:bg-[#3f6fd6] text-white rounded-[11px]
                         py-[13px] text-sm font-semibold transition-colors duration-150
                         disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-money-invest"
            >
              Adicionar à carteira
            </button>
          </form>

          <div className="card px-6 pt-2 pb-3">
            <div className="flex items-center justify-between py-4 border-b border-[#f1f0ea]">
              <h3 className="card-title">Carteira</h3>
              <ExportButton items={investments} filenamePrefix="investimentos" />
            </div>

            {investments.length === 0 ? (
              <EmptyState
                title="Nenhum investimento registrado"
                subtitle="Use o formulário acima para adicionar o primeiro."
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
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-medium truncate">
                        {i.description || i.type}
                      </div>
                      <div className="text-xs text-ink-faint mt-0.5">
                        {i.type}
                        {i.rate ? ` · ${formatRate(i.rate)} ao mês` : ''}
                        {yields > 0 ? ` · ${formatCurrency(yields)} recebidos` : ''}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="font-display font-semibold text-[14.5px]">
                        {formatCurrencyShort(i.amount)}
                      </div>
                      <div className="mt-0.5">
                        {monthly > 0 ? (
                          <span className="text-xs text-money-in font-semibold">
                            +{formatCurrency(monthly)}/mês
                          </span>
                        ) : (
                          <YieldInput onAdd={(v) => onAddYield(i.id, v)} />
                        )}
                      </div>
                    </div>
                    {monthly > 0 && (
                      <div className="w-[92px] text-right">
                        <YieldInput onAdd={(v) => onAddYield(i.id, v)} />
                      </div>
                    )}
                    <button
                      type="button"
                      onClick={() => onRemove(i.id)}
                      title="Remover"
                      className="text-[#c4c3bc] hover:text-money-out text-[17px] leading-none px-1 py-0.5
                                 opacity-0 group-hover:opacity-100 focus:opacity-100
                                 transition-all duration-150"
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
