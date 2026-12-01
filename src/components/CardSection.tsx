import { useState } from 'react'
import { MoneyInput } from './MoneyInput'
import type { Actions } from '../data/actions'
import { CUSTOM_COLORS } from '../utils/categories'
import { formatCurrencyShort } from '../utils/format'
import { formatMoneyInput, parseMoney } from '../utils/money'
import type { CreditCard, Settings } from '../types'

const ghost =
  'press border border-line-strong rounded-[9px] px-3 py-[7px] text-[12.5px] font-medium ' +
  'text-ink-muted bg-surface hover:text-ink hover:border-line-hover'

const day = (v: string) => {
  const n = Number(v)
  return Number.isInteger(n) && n >= 1 && n <= 31 ? n : null
}

/* Credit cards: name, closing and due days, optional limit. */
export function CardSection({ settings, actions }: { settings: Settings; actions: Actions }) {
  const cards = settings.cards ?? []
  const [editing, setEditing] = useState<CreditCard | null>(null)
  const [name, setName] = useState('')
  const [closing, setClosing] = useState('')
  const [due, setDue] = useState('')
  const [limit, setLimit] = useState('')
  const [color, setColor] = useState(CUSTOM_COLORS[1])

  const closingDay = day(closing)
  const dueDay = day(due)
  const parsedLimit = parseMoney(limit)
  const canSave = name.trim().length > 0 && closingDay !== null && dueDay !== null

  const reset = () => {
    setEditing(null)
    setName('')
    setClosing('')
    setDue('')
    setLimit('')
  }

  const edit = (c: CreditCard) => {
    setEditing(c)
    setName(c.name)
    setClosing(String(c.closingDay))
    setDue(String(c.dueDay))
    setLimit(c.limit ? formatMoneyInput(c.limit) : '')
    setColor(c.color)
  }

  return (
    <section className="card p-5 sm:p-[26px]">
      <h3 className="font-display text-[17px] font-semibold">Cartões de crédito</h3>
      <p className="text-[13.5px] text-ink-muted mt-1.5 mb-5">
        Compras no cartão entram no mês em que a fatura vence, que é quando o dinheiro sai de fato.
        Compras a partir do dia de fechamento vão para a fatura seguinte.
      </p>

      {cards.length > 0 && (
        <div className="flex flex-col mb-4">
          {cards.map((c) => (
            <div key={c.id} className="flex items-center gap-3 py-2.5 border-b border-line-soft last:border-0">
              <span className="w-2.5 h-8 rounded-full flex-none" style={{ background: c.color }} />
              <div className="flex-1 min-w-0">
                <div className="text-sm font-medium truncate">{c.name}</div>
                <div className="text-xs text-ink-faint">
                  fecha dia {c.closingDay} · vence dia {c.dueDay}
                  {c.limit ? ` · limite ${formatCurrencyShort(c.limit)}` : ''}
                </div>
              </div>
              <button type="button" onClick={() => edit(c)} className={ghost}>
                Editar
              </button>
              <button
                type="button"
                onClick={() => actions.removeCard(c.id)}
                aria-label={`Remover o cartão ${c.name}`}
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
          if (!canSave) return
          actions.saveCard({
            id: editing?.id ?? crypto.randomUUID(),
            name: name.trim(),
            color,
            closingDay: closingDay as number,
            dueDay: dueDay as number,
            ...(parsedLimit > 0 ? { limit: parsedLimit } : {}),
            createdAt: editing?.createdAt ?? new Date().toISOString(),
          })
          reset()
        }}
        className="flex flex-col gap-2"
      >
        <div className="flex flex-col sm:flex-row gap-2">
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Nome, ex: PicPay"
            aria-label="Nome do cartão"
            maxLength={20}
            className="field sm:flex-[1.3]"
          />
          <input
            inputMode="numeric"
            value={closing}
            onChange={(e) => setClosing(e.target.value.replace(/\D/g, '').slice(0, 2))}
            placeholder="Fecha dia"
            aria-label="Dia de fechamento"
            className="field sm:!w-[100px]"
          />
          <input
            inputMode="numeric"
            value={due}
            onChange={(e) => setDue(e.target.value.replace(/\D/g, '').slice(0, 2))}
            placeholder="Vence dia"
            aria-label="Dia de vencimento"
            className="field sm:!w-[100px]"
          />
          <MoneyInput
            value={limit}
            onChange={setLimit}
            placeholder="Limite (opcional)"
            aria-label="Limite do cartão"
            className="field sm:flex-1"
          />
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          {CUSTOM_COLORS.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setColor(c)}
              aria-label={`Cor ${c}`}
              aria-pressed={color === c}
              className="press w-6 h-6 rounded-full border-2"
              style={{ background: c, borderColor: color === c ? 'rgb(var(--ink))' : 'transparent' }}
            />
          ))}
          <div className="ml-auto flex gap-2">
            {editing && (
              <button type="button" onClick={reset} className={ghost}>
                Cancelar
              </button>
            )}
            <button type="submit" disabled={!canSave} className={`${ghost} disabled:opacity-40`}>
              {editing ? 'Salvar cartão' : 'Adicionar cartão'}
            </button>
          </div>
        </div>
      </form>
    </section>
  )
}
