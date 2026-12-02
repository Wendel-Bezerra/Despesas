import { useMemo } from 'react'
import { CountUp } from '../components/CountUp'
import { EmptyState } from '../components/EmptyState'
import { ExportButton } from '../components/ExportButton'
import { categoryBreakdown } from '../utils/breakdown'
import { cashFlow, summarizeMonth, type MonthSummary } from '../utils/finance'
import { formatCurrencyShort, formatPercent } from '../utils/format'
import { formatMonthShort, prevMonthKey, type MonthKey } from '../utils/months'
import { paymentBreakdown } from '../utils/payment'
import type { AppData, Transaction } from '../types'

const TREND_MONTHS = 6

interface Props {
  data: AppData
  summary: MonthSummary
  allExpenses: Transaction[]
  selectedMonth: MonthKey
}

/* Stat values count up on first show and when the month changes. */
const Money = ({ value }: { value: number }) => (
  <CountUp value={value} text={formatCurrencyShort(value)} format={formatCurrencyShort} />
)

export function ReportsView({ data, summary, selectedMonth }: Props) {
  const {
    expenses: expensesForMonth,
    totalExpenses,
    investedThisMonth,
    investedToDate,
    income,
    extras,
    withdrawn,
    balance,
    savingsRate,
  } = summary
  const legend = useMemo(() => categoryBreakdown(expensesForMonth), [expensesForMonth])
  const methods = useMemo(() => paymentBreakdown(expensesForMonth), [expensesForMonth])

  /* Same categories last month — the arrow says whether this month spent more or less. */
  const previous = useMemo(() => {
    const prev = summarizeMonth(data, prevMonthKey(selectedMonth))
    return new Map(categoryBreakdown(prev.expenses).map((c) => [c.key, c.amount]))
  }, [data, selectedMonth])

  const flow = useMemo(() => cashFlow(data, selectedMonth, TREND_MONTHS), [data, selectedMonth])
  const flowMax = Math.max(1, ...flow.flatMap((m) => [m.income, m.expenses]))
  const hasFlow = flow.some((m) => m.expenses > 0 || m.invested > 0)
  const rated = flow.filter((m) => m.savingsRate !== null && (m.expenses > 0 || m.invested > 0))
  const avgRate =
    rated.length > 0 ? rated.reduce((s, m) => s + (m.savingsRate ?? 0), 0) / rated.length : null

  return (
    <div className="flex flex-col gap-4 max-w-[1120px] stagger">
      {/* Renda − gastos − investido = sobrou. */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-money-in-soft border border-money-in-line rounded-2xl px-[21px] py-5">
          <div className="text-[12.5px] text-money-in font-medium">Entrou</div>
          <div className="stat-value text-[26px] text-money-in mt-2.5">
            <Money value={income + withdrawn} />
          </div>
          <div className="text-xs text-money-in/70 mt-[5px]">
            {[
              'salário',
              extras > 0 ? `${formatCurrencyShort(extras)} de extras` : '',
              withdrawn > 0 ? `${formatCurrencyShort(withdrawn)} de resgates` : '',
            ]
              .filter(Boolean)
              .join(' + ')}
          </div>
        </div>
        <div className="bg-money-out-soft border border-money-out-line rounded-2xl px-[21px] py-5">
          <div className="text-[12.5px] text-money-out font-medium">Saiu</div>
          <div className="stat-value text-[26px] text-money-out mt-2.5">
            <Money value={totalExpenses} />
          </div>
          <div className="text-xs text-money-out/70 mt-[5px]">gastos do mês</div>
        </div>
        <div className="bg-money-invest-soft border border-money-invest-line rounded-2xl px-[21px] py-5">
          <div className="text-[12.5px] text-money-invest font-medium">Investido</div>
          <div className="stat-value text-[26px] text-money-invest mt-2.5">
            <Money value={investedThisMonth} />
          </div>
          <div className="text-xs text-money-invest/70 mt-[5px]">
            saldo acumulado {formatCurrencyShort(investedToDate)}
          </div>
        </div>
        <div className="card px-[21px] py-5">
          <div className="flex items-center justify-between">
            <span className="text-[12.5px] text-ink-muted font-medium">Sobrou</span>
            {savingsRate !== null && (
              <span
                className="text-[11px] font-semibold px-[9px] py-[3px] rounded-full"
                title="Taxa de poupança: parte da renda que não virou gasto"
                style={{
                  color: savingsRate >= 0 ? 'rgb(var(--in))' : 'rgb(var(--out))',
                  background: savingsRate >= 0 ? 'rgb(var(--in-soft))' : 'rgb(var(--out-soft))',
                }}
              >
                poupou {formatPercent(Math.max(0, savingsRate))}
              </span>
            )}
          </div>
          <div
            className="stat-value text-[26px] mt-2.5"
            style={{ color: balance >= 0 ? 'rgb(var(--in))' : 'rgb(var(--out))' }}
          >
            <Money value={balance} />
          </div>
          <div className="text-xs text-ink-faint mt-[5px]">depois de gastos e aportes</div>
        </div>
      </div>

      <div className="card p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
          <h3 className="card-title">Gastos por categoria</h3>
          <ExportButton items={expensesForMonth} filenamePrefix={`relatorio-${selectedMonth}`} />
        </div>

        {legend.length === 0 ? (
          <EmptyState
            title="Sem gastos neste mês"
            subtitle="As categorias aparecem aqui quando houver lançamentos."
          />
        ) : (
          <div className="flex flex-col gap-4">
            {legend.map((c) => {
              const before = previous.get(c.key) ?? 0
              const delta = before > 0 ? ((c.amount - before) / before) * 100 : null
              return (
                <div key={c.key}>
                  <div className="flex justify-between gap-3 text-[13px] mb-1.5">
                    <span className="font-medium">{c.label}</span>
                    <span className="text-ink-muted tabular-nums text-right">
                      {formatCurrencyShort(c.amount)} · {formatPercent(c.pct)}
                      {delta !== null && Math.abs(delta) >= 1 && (
                        <span
                          className="ml-2 font-semibold"
                          title="Comparado ao mês anterior"
                          style={{ color: delta > 0 ? 'rgb(var(--out))' : 'rgb(var(--in))' }}
                        >
                          {delta > 0 ? '▲' : '▼'} {formatPercent(Math.abs(delta))}
                        </span>
                      )}
                      {delta === null && previous.size > 0 && (
                        <span className="ml-2 text-ink-faint">novo</span>
                      )}
                    </span>
                  </div>
                  <div className="h-3 bg-track rounded-md overflow-hidden">
                    <div
                      className="bar-grow h-full rounded-md"
                      style={{ width: `${c.barPct}%`, background: c.color }}
                    />
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>

      {methods.length > 0 && (
        <div className="card p-5 sm:p-6">
          <div className="flex flex-wrap items-baseline justify-between gap-2 mb-4">
            <h3 className="card-title">Por forma de pagamento</h3>
            <span className="text-[12.5px] text-ink-faint">quanto saiu no Pix, no cartão…</span>
          </div>
          {/* One stacked bar shows the split at a glance; the list gives the numbers. */}
          <div className="h-3 rounded-md overflow-hidden bg-track">
            {/* The whole split grows as one bar; growing each slice alone would open gaps. */}
            <div className="bar-grow flex h-full gap-[2px]">
              {methods.map((m) => (
                <div
                  key={m.key}
                  title={`${m.label} ${formatPercent(m.pct)}`}
                  className="h-full"
                  style={{ width: `${m.pct}%`, background: m.color }}
                />
              ))}
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-x-6 gap-y-3 mt-4">
            {methods.map((m) => (
              <div key={m.key} className="flex items-center gap-2.5 text-[13px]">
                <span className="w-2.5 h-2.5 rounded-full flex-none" style={{ background: m.color }} />
                <span className="font-medium flex-1 min-w-0 truncate">
                  {m.label}
                  <span className="text-ink-faint font-normal">
                    {' '}
                    · {m.count} {m.count === 1 ? 'gasto' : 'gastos'}
                  </span>
                </span>
                <span className="text-ink-muted tabular-nums">
                  {formatCurrencyShort(m.amount)} · {formatPercent(m.pct)}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="card p-5 sm:p-6">
        <div className="flex flex-wrap items-baseline justify-between gap-2 mb-1.5">
          <h3 className="card-title">Entradas × saídas</h3>
          <span className="text-[12.5px] text-ink-faint">
            últimos {TREND_MONTHS} meses
            {avgRate !== null ? ` · poupança média ${formatPercent(Math.max(0, avgRate))}` : ''}
          </span>
        </div>

        {!hasFlow ? (
          <EmptyState
            title="Ainda não há histórico"
            subtitle="A evolução aparece conforme você registra despesas ao longo dos meses."
          />
        ) : (
          <>
            <div className="flex items-center gap-4 text-[12px] text-ink-muted mt-2">
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-[3px] bg-money-in" /> renda
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-[3px] bg-money-out" /> gastos
              </span>
            </div>
            <div className="flex items-end gap-2 sm:gap-5 h-[200px] pt-4">
              {flow.map((m) => {
                const current = m.month === selectedMonth
                const h = (v: number) => (v > 0 ? Math.max(3, (v / flowMax) * 100) : 1.5)
                return (
                  <div
                    key={m.month}
                    className="flex-1 min-w-0 flex flex-col items-center gap-2 h-full justify-end"
                  >
                    <span
                      className="text-[10px] sm:text-[11.5px] font-semibold whitespace-nowrap tabular-nums"
                      title="Taxa de poupança do mês"
                      style={{
                        color:
                          m.savingsRate === null
                            ? 'rgb(var(--ink-faint))'
                            : m.savingsRate >= 0
                              ? 'rgb(var(--in))'
                              : 'rgb(var(--out))',
                      }}
                    >
                      {m.savingsRate === null || (m.expenses === 0 && m.invested === 0)
                        ? '—'
                        : formatPercent(m.savingsRate)}
                    </span>
                    <div className="w-full max-w-[64px] flex items-end gap-[3px] h-full">
                      <div
                        className="bar-rise flex-1 rounded-t-md rounded-b-[2px]"
                        title={`Renda ${formatCurrencyShort(m.income)}`}
                        style={{
                          height: `${h(m.income)}%`,
                          background: current ? 'rgb(var(--in))' : 'color-mix(in srgb, rgb(var(--in)) 30%, rgb(var(--surface)))',
                        }}
                      />
                      <div
                        className="bar-rise flex-1 rounded-t-md rounded-b-[2px]"
                        title={`Gastos ${formatCurrencyShort(m.expenses)}`}
                        style={{
                          height: `${h(m.expenses)}%`,
                          background: current ? 'rgb(var(--out))' : 'color-mix(in srgb, rgb(var(--out)) 30%, rgb(var(--surface)))',
                        }}
                      />
                    </div>
                    <span
                      className={`text-xs ${current ? 'text-ink font-semibold' : 'text-ink-faint'}`}
                    >
                      {formatMonthShort(m.month)}
                    </span>
                  </div>
                )
              })}
            </div>
            <p className="text-[11.5px] text-ink-faint mt-3">
              O número sobre cada mês é a taxa de poupança: quanto da renda não virou gasto. Acima de
              20% é um bom sinal.
            </p>
          </>
        )}
      </div>
    </div>
  )
}
