import { useEffect, useState } from 'react'
import { ExportButton } from '../components/ExportButton'
import { formatCurrencyShort } from '../utils/format'
import { formatMonthLabel, type MonthKey } from '../utils/months'
import type { Transaction } from '../types'

interface Props {
  salary: number
  balance: number
  investedThisMonth: number
  investedToDate: number
  selectedMonth: MonthKey
  allTransactions: Transaction[]
  onSaveSalary: (value: number) => void
}

export function SettingsView({
  salary,
  balance,
  investedThisMonth,
  investedToDate,
  selectedMonth,
  allTransactions,
  onSaveSalary,
}: Props) {
  const [value, setValue] = useState(salary > 0 ? String(salary) : '')
  const [saved, setSaved] = useState(false)

  /* Reflect an external change (e.g. a fresh load) without clobbering typing. */
  useEffect(() => {
    setValue(salary > 0 ? String(salary) : '')
  }, [salary])

  useEffect(() => {
    if (!saved) return
    const t = setTimeout(() => setSaved(false), 1800)
    return () => clearTimeout(t)
  }, [saved])

  const parsed = Number.parseFloat(value.replace(',', '.'))
  const canSave = Number.isFinite(parsed) && parsed >= 0

  const submit = () => {
    if (!canSave) return
    onSaveSalary(parsed)
    setSaved(true)
  }

  return (
    <div className="max-w-[560px] animate-fade-up">
      <form
        onSubmit={(e) => {
          e.preventDefault()
          submit()
        }}
        className="card p-5 sm:p-[26px]"
      >
        <h3 className="font-display text-[17px] font-semibold">Renda mensal</h3>
        <p className="text-[13.5px] text-[#797e88] mt-1.5 mb-5">
          É a base de todo o cálculo do seu saldo livre.
        </p>

        <label className="field-label" htmlFor="salary">
          Salário / renda (R$)
        </label>
        <div className="flex gap-2.5">
          <input
            id="salary"
            type="number"
            step="0.01"
            min="0"
            value={value}
            onChange={(e) => setValue(e.target.value)}
            placeholder="0,00"
            className="field flex-1 !py-[13px] text-[15px]"
          />
          <button
            type="submit"
            disabled={!canSave}
            className="bg-money-in hover:bg-[#188a52] text-white rounded-[11px] px-[22px] py-[13px]
                       text-sm font-semibold whitespace-nowrap transition-colors duration-150
                       disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-money-in"
          >
            {saved ? 'Salvo ✓' : 'Salvar'}
          </button>
        </div>

        <div className="mt-6 px-[18px] py-4 bg-[#f7f7f4] rounded-xl flex justify-between items-center">
          <div>
            <div className="text-[12.5px] text-ink-muted">
              Saldo livre depois das despesas e aportes
            </div>
            <div className="text-xs text-ink-faint mt-0.5 capitalize">
              Renda − despesas − investimentos de {formatMonthLabel(selectedMonth)}
            </div>
          </div>
          <span
            className="font-display font-semibold text-[22px]"
            style={{ color: balance >= 0 ? '#1f9d5f' : '#e0554c' }}
          >
            {formatCurrencyShort(balance)}
          </span>
        </div>

        <div className="mt-2.5 px-[18px] py-4 bg-money-invest-soft rounded-xl flex justify-between items-center">
          <div>
            <div className="text-[12.5px] text-[#3a5aa8]">Saldo investido</div>
            <div className="text-xs text-[#3a5aa8]/70 mt-0.5">
              Aplicado + rendimentos · {formatCurrencyShort(investedThisMonth)} aplicado neste mês
            </div>
          </div>
          <span className="font-display font-semibold text-[22px] text-money-invest">
            {formatCurrencyShort(investedToDate)}
          </span>
        </div>
      </form>

      <div className="card p-5 sm:p-[26px] mt-4">
        <h3 className="font-display text-[17px] font-semibold">Seus dados</h3>
        <p className="text-[13.5px] text-[#797e88] mt-1.5 mb-5">
          Tudo fica salvo apenas no seu navegador (localStorage). Exporte para ter uma cópia.
        </p>
        <div className="flex items-center justify-between">
          <span className="text-[13.5px] text-ink-muted">
            {allTransactions.length}{' '}
            {allTransactions.length === 1 ? 'registro guardado' : 'registros guardados'}
          </span>
          <ExportButton items={allTransactions} filenamePrefix="saldo-backup" />
        </div>
      </div>

      <div className="card p-5 sm:p-[26px] mt-4">
        <h3 className="font-display text-[17px] font-semibold mb-3.5">Legenda de cores</h3>
        <div className="flex flex-col gap-3">
          {[
            ['#1f9d5f', 'Verde — entradas e saldo positivo'],
            ['#e0554c', 'Vermelho — despesas'],
            ['#4f7ce6', 'Azul — investimentos'],
          ].map(([color, label]) => (
            <div key={color} className="flex items-center gap-3">
              <span
                className="w-3.5 h-3.5 rounded flex-none"
                style={{ background: color }}
              />
              <span className="text-sm">{label}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
