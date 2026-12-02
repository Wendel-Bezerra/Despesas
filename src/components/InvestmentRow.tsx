import { useState } from 'react'
import { MoneyInput } from './MoneyInput'
import type { Actions } from '../data/actions'
import { formatCurrency, formatCurrencyShort, formatDateShort, formatRate } from '../utils/format'
import { investmentColor, isCdiLinked, monthYield, needsCdi } from '../utils/investments'
import { parseMoney } from '../utils/money'
import { formatMonthShort, getTransactionMonth, type MonthKey } from '../utils/months'
import { getTotalValue, getWithdrawnTotal, getYieldTotal } from '../utils/totals'
import type { Transaction } from '../types'

type Mode = 'yield' | 'withdraw' | null

interface Props {
  item: Transaction
  /* The open month — its turn is the next one to pay */
  month: MonthKey
  /* CDI in % per year from settings — investments paying a % of the CDI need it */
  cdiAnnual?: number
  goalName?: string
  actions: Actions
  onEdit: (t: Transaction) => void
}

/* Effective monthly rates have many decimals; two are enough to read. */
const rate2 = (rate: number): string =>
  `${rate.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}%`

const pill =
  'press rounded-full px-3 py-1.5 text-[12px] font-semibold border transition-colors duration-150'

/* One position of the carteira: value now, quick "rendimento" / "resgate", and its history. */
export function InvestmentRow({ item: i, month, cdiAnnual, goalName, actions, onEdit }: Props) {
  const [mode, setMode] = useState<Mode>(null)
  const [value, setValue] = useState('')
  const [showHistory, setShowHistory] = useState(false)

  const yields = getYieldTotal(i)
  const withdrawn = getWithdrawnTotal(i)
  const current = getTotalValue(i)
  const next = monthYield(i, month, cdiAnnual)
  const cdiLinked = isCdiLinked(i)
  const missingCdi = needsCdi(i, cdiAnnual)
  const monthly = next.amount
  const parsed = parseMoney(value)
  const valid = parsed > 0 && (mode !== 'withdraw' || parsed <= current + 0.001)

  const open = (m: Mode) => {
    setMode(mode === m ? null : m)
    setValue('')
  }

  const submit = () => {
    if (!valid) return
    if (mode === 'yield') actions.addYield(i.id, parsed)
    else if (mode === 'withdraw') actions.withdraw(i.id, parsed)
    setMode(null)
    setValue('')
  }

  const history = [
    ...(i.yields ?? []).map((y) => ({ ...y, kind: 'yield' as const })),
    ...(i.withdrawals ?? []).map((w) => ({ ...w, kind: 'withdraw' as const })),
  ].sort((a, b) => b.createdAt.localeCompare(a.createdAt))

  return (
    <div className="group py-3.5 border-b border-line-soft last:border-0">
      <div className="flex items-center gap-[13px]">
        <span
          className="w-[38px] h-2.5 rounded-[5px] flex-none"
          style={{ background: investmentColor(i.type) }}
        />
        <button
          type="button"
          onClick={() => onEdit(i)}
          title="Editar"
          className="flex-1 min-w-0 text-left"
        >
          <div className="text-sm font-medium truncate">{i.description || i.type}</div>
          <div className="text-xs text-ink-faint mt-0.5">
            {i.type}
            {` · ${formatMonthShort(getTransactionMonth(i))}`}
            {cdiLinked
              ? ` · ${formatRate(i.cdiPercent!)} do CDI`
              : i.rate
                ? ` · ${formatRate(i.rate)} ao mês`
                : ''}
            {goalName ? ` · meta ${goalName}` : ''}
          </div>
        </button>
        <div className="text-right">
          <div className="font-display font-semibold text-[14.5px] tabular-nums">
            {formatCurrencyShort(current)}
          </div>
          {monthly > 0 && (
            <div
              className="text-xs text-money-in font-semibold"
              title={
                next.days < next.monthDays
                  ? `Proporcional: ${next.days} de ${next.monthDays} dias aplicados neste mês`
                  : 'Entra sozinho quando o mês for fechado, sobre o valor atual'
              }
            >
              +{formatCurrency(monthly)} na virada
            </div>
          )}
          {missingCdi && (
            <div className="text-xs text-money-out font-semibold">Informe o CDI</div>
          )}
        </div>
        <button
          type="button"
          onClick={() => actions.removeTransaction(i.id)}
          title="Remover"
          aria-label={`Remover ${i.description || i.type}`}
          /* Always visible on touch — there is no hover to reveal it. */
          className="press text-ink-ghost hover:text-money-out text-xl leading-none px-2 py-1 -mr-1
                     lg:opacity-0 lg:group-hover:opacity-100 focus:opacity-100"
        >
          ×
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-2 mt-2.5 sm:pl-[51px]">
        <button
          type="button"
          onClick={() => open('yield')}
          aria-pressed={mode === 'yield'}
          className={`${pill} ${
            mode === 'yield'
              ? 'bg-money-in text-white border-money-in'
              : 'text-money-in border-money-in-line bg-money-in-soft hover:border-money-in'
          }`}
        >
          + Rendimento
        </button>
        <button
          type="button"
          onClick={() => open('withdraw')}
          aria-pressed={mode === 'withdraw'}
          disabled={current <= 0}
          className={`${pill} disabled:opacity-40 ${
            mode === 'withdraw'
              ? 'bg-night text-white border-night'
              : 'text-ink-muted border-line-strong bg-surface hover:text-ink'
          }`}
        >
          Resgatar
        </button>
        {history.length > 0 && (
          <button
            type="button"
            onClick={() => setShowHistory((v) => !v)}
            aria-expanded={showHistory}
            className="press text-[12px] font-medium text-ink-muted hover:text-ink px-1"
          >
            {showHistory ? 'Ocultar' : 'Histórico'} · {history.length}
          </button>
        )}
        {(yields > 0 || withdrawn > 0) && (
          <span className="text-[11.5px] text-ink-faint tabular-nums ml-auto">
            aplicado {formatCurrencyShort(i.amount)}
            {yields > 0 ? ` · +${formatCurrencyShort(yields)} rend.` : ''}
            {withdrawn > 0 ? ` · −${formatCurrencyShort(withdrawn)} resg.` : ''}
          </span>
        )}
      </div>

      {mode && (
        <form
          onSubmit={(e) => {
            e.preventDefault()
            submit()
          }}
          onKeyDown={(e) => e.key === 'Escape' && setMode(null)}
          className="mt-2.5 sm:ml-[51px] p-3 rounded-xl bg-subtle flex flex-col sm:flex-row sm:items-center gap-2 animate-fade-up"
        >
          <span className="text-[12.5px] text-ink-muted sm:flex-1">
            {mode === 'yield'
              ? 'Quanto este investimento rendeu? Soma ao saldo investido.'
              : `Quanto vai resgatar? Volta para o saldo do mês (até ${formatCurrency(current)}).`}
          </span>
          <div className="flex gap-2">
            <MoneyInput
              autoFocus
              value={value}
              onChange={setValue}
              placeholder="R$ 0,00"
              aria-label={mode === 'yield' ? 'Valor do rendimento' : 'Valor do resgate'}
              className="field !w-[130px] !py-2"
            />
            <button
              type="submit"
              disabled={!valid}
              className={`press rounded-[10px] px-4 text-[13px] font-semibold text-white disabled:opacity-40 ${
                mode === 'yield' ? 'bg-money-in' : 'bg-night'
              }`}
            >
              {mode === 'yield' ? 'Lançar' : 'Resgatar'}
            </button>
          </div>
        </form>
      )}

      {showHistory && (
        <ul className="mt-2.5 sm:ml-[51px] flex flex-col animate-fade-up">
          {history.map((h) => (
            <li
              key={h.id}
              className="flex items-center gap-3 py-1.5 text-[12.5px] border-b border-line-soft last:border-0"
            >
              <span className="flex-1 text-ink-muted">
                {h.kind === 'withdraw'
                  ? 'Resgate'
                  : h.auto && h.fromMonth
                    ? `Rendimento de ${formatMonthShort(h.fromMonth)}${
                        h.rate
                          ? h.cdiPercent
                            ? ` (${formatRate(h.cdiPercent)} do CDI · ${rate2(h.rate)}`
                            : ` (${formatRate(h.rate)}`
                          : ''
                      }${
                        h.rate && h.days && h.monthDays ? ` · ${h.days} de ${h.monthDays} dias)` : h.rate ? ')' : ''
                      }`
                    : 'Rendimento'}
                {h.createdAt ? ` · ${formatDateShort(h.createdAt)}` : ''}
              </span>
              <span
                className={`font-semibold tabular-nums ${
                  h.kind === 'yield' ? 'text-money-in' : 'text-ink'
                }`}
              >
                {h.kind === 'yield' ? '+' : '−'}
                {formatCurrency(h.amount)}
              </span>
              <button
                type="button"
                onClick={() =>
                  h.kind === 'yield'
                    ? actions.removeYield(i.id, h.id)
                    : actions.removeWithdrawal(i.id, h.id)
                }
                aria-label={`Apagar ${h.kind === 'yield' ? 'rendimento' : 'resgate'}`}
                className="press text-ink-ghost hover:text-money-out text-base leading-none px-1.5"
              >
                ×
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
