import { useState } from 'react'
import { MoneyInput } from '../../components/MoneyInput'
import { activeCategories, categoryForType, categoryLabel } from '../../utils/categories'
import { formatCurrencyShort } from '../../utils/format'
import { parseMoney } from '../../utils/money'
import { formatMonthLabel } from '../../utils/months'
import { PAYMENT_METHODS, paymentInfo } from '../../utils/payment'
import type { PaymentMethod } from '../../types'
import { ghostButton, sectionHint, sectionTitle, type SettingsProps } from './shared'

export function RecurringSection({ data, actions }: SettingsProps) {
  const [description, setDescription] = useState('')
  const [amount, setAmount] = useState('')
  const [category, setCategory] = useState('moradia')
  const [dueDay, setDueDay] = useState('')
  const [method, setMethod] = useState<PaymentMethod | ''>('')
  const [launchNow, setLaunchNow] = useState(true)
  const month = data.settings.activeMonth
  const applied = new Set(data.months[month]?.recurringApplied ?? [])

  const parsed = parseMoney(amount)
  const canAdd = description.trim().length > 0 && parsed > 0
  const total = data.recurring.filter((r) => r.active).reduce((s, r) => s + r.amount, 0)

  return (
    <section className="card p-5 sm:p-[26px]">
      <div className="flex items-baseline justify-between gap-3">
        <h3 className={sectionTitle}>Despesas fixas</h3>
        {total > 0 && (
          <span className="text-[13px] text-money-out font-semibold tabular-nums">
            {formatCurrencyShort(total)}/mês
          </span>
        )}
      </div>
      <p className={sectionHint}>
        Aluguel, internet, assinaturas… São lançadas sozinhas toda vez que um mês abre. Com o dia de
        vencimento, viram contas a pagar no Resumo.
      </p>

      {data.recurring.length > 0 && (
        <div className="flex flex-col mb-4">
          {data.recurring.map((r) => {
            const cat = categoryForType(r.type)
            return (
              <div key={r.id} className="flex items-center gap-3 py-2.5 border-b border-line-soft last:border-0">
                <span
                  className="w-8 h-8 rounded-[10px] flex-none flex items-center justify-center text-sm"
                  style={{ background: cat.soft, color: cat.color, opacity: r.active ? 1 : 0.45 }}
                >
                  {cat.icon}
                </span>
                <div className={`flex-1 min-w-0 ${r.active ? '' : 'opacity-50'}`}>
                  <div className="text-sm font-medium truncate">{r.description}</div>
                  <div className="text-xs text-ink-faint">
                    {cat.label}
                    {r.method ? ` · ${paymentInfo(r.method).label}` : ''}
                    {r.dueDay ? ` · vence dia ${r.dueDay}` : ''}
                    {r.active && applied.has(r.id) ? ' · lançada neste mês' : ''}
                    {!r.active ? ' · pausada' : ''}
                  </div>
                </div>
                <span className="text-sm font-semibold tabular-nums">{formatCurrencyShort(r.amount)}</span>
                <button
                  type="button"
                  onClick={() => actions.saveRecurring({ ...r, active: !r.active }, false)}
                  className={ghostButton}
                >
                  {r.active ? 'Pausar' : 'Retomar'}
                </button>
                <button
                  type="button"
                  onClick={() => actions.removeRecurring(r.id)}
                  aria-label={`Remover ${r.description}`}
                  className="press text-ink-ghost hover:text-money-out text-lg leading-none px-1.5"
                >
                  ×
                </button>
              </div>
            )
          })}
        </div>
      )}

      <form
        onSubmit={(e) => {
          e.preventDefault()
          if (!canAdd) return
          actions.saveRecurring(
            {
              id: crypto.randomUUID(),
              description: description.trim(),
              type: categoryLabel(category),
              amount: parsed,
              active: true,
              createdAt: new Date().toISOString(),
              ...(Number(dueDay) >= 1 ? { dueDay: Math.min(31, Number(dueDay)) } : {}),
              ...(method ? { method } : {}),
            },
            launchNow,
          )
          setDescription('')
          setAmount('')
          setDueDay('')
        }}
        className="flex flex-col gap-2"
      >
        <div className="flex flex-col sm:flex-row gap-2">
          <input
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Ex: Aluguel"
            aria-label="Descrição da despesa fixa"
            className="field sm:flex-[1.4]"
          />
          <MoneyInput
            value={amount}
            onChange={setAmount}
            placeholder="R$"
            aria-label="Valor mensal"
            className="field sm:flex-1"
          />
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            aria-label="Categoria"
            className="field sm:flex-1 cursor-pointer"
          >
            {activeCategories().map((c) => (
              <option key={c.key} value={c.key}>
                {c.label}
              </option>
            ))}
          </select>
          <select
            value={method}
            onChange={(e) => setMethod(e.target.value as PaymentMethod | '')}
            aria-label="Forma de pagamento (opcional)"
            className="field sm:!w-[124px] cursor-pointer"
          >
            <option value="">Pagamento</option>
            {PAYMENT_METHODS.map((m) => (
              <option key={m.key} value={m.key}>
                {m.label}
              </option>
            ))}
          </select>
          <input
            type="text"
            inputMode="numeric"
            value={dueDay}
            onChange={(e) => setDueDay(e.target.value.replace(/\D/g, '').slice(0, 2))}
            placeholder="Vence dia"
            aria-label="Dia de vencimento (opcional)"
            title="Opcional: com o dia de vencimento, a despesa vira uma conta a pagar"
            className="field sm:!w-[104px]"
          />
        </div>
        <div className="flex items-center justify-between gap-3">
          <label className="flex items-center gap-2 text-[13px] text-ink-muted cursor-pointer">
            <input
              type="checkbox"
              checked={launchNow}
              onChange={(e) => setLaunchNow(e.target.checked)}
              className="w-4 h-4 accent-night"
            />
            Lançar também em {formatMonthLabel(month)}
          </label>
          <button type="submit" disabled={!canAdd} className={`${ghostButton} disabled:opacity-40`}>
            Adicionar
          </button>
        </div>
      </form>
    </section>
  )
}
