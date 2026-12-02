import { formatCurrency } from '../../utils/format'
import { formatMonthLabel } from '../../utils/months'
import type { ExpenseFormState } from './useExpenseForm'

/* Which card the purchase goes on, and in how many parcels. */
export function ExpensePaymentFields({ form }: { form: ExpenseFormState }) {
  const { editing, method, cards, cardId, setCardId, card, fill, landsLater, targetMonth } = form
  const { parcels, setParcels, isSplit, parsedAmount } = form

  return (
    <>
      {method === 'credito' && cards.length > 0 && (
        <div className="mt-3">
          <label className="field-label" htmlFor="pay-with">
            Qual cartão
          </label>
          <select
            id="pay-with"
            value={cardId}
            onChange={(e) => {
              fill.touch('card')
              setCardId(e.target.value)
            }}
            className="field cursor-pointer"
          >
            <option value="">Outro cartão (sem fatura)</option>
            {cards.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
          {landsLater && (
            <p className="text-[12px] text-ink-faint mt-1.5">
              Entra na fatura de {formatMonthLabel(targetMonth)}, que vence dia {card?.dueDay}.
            </p>
          )}
        </div>
      )}
      {method === 'credito' && cards.length === 0 && (
        <p className="text-[12px] text-ink-faint mt-2">
          Cadastre o cartão em Ajustes para a compra cair na fatura certa e controlar o limite.
        </p>
      )}

      {!editing && (
        <div className="mt-3.5">
          <label className="field-label" htmlFor="parcels">
            Pagamento
          </label>
          <div className="flex items-center gap-2.5">
            <select
              id="parcels"
              value={parcels}
              onChange={(e) => setParcels(Number(e.target.value))}
              className="field cursor-pointer !w-auto"
            >
              <option value={1}>À vista</option>
              {Array.from({ length: 23 }, (_, i) => i + 2).map((n) => (
                <option key={n} value={n}>
                  {n}x
                </option>
              ))}
            </select>
            {isSplit && parsedAmount > 0 && (
              <span className="text-[12.5px] text-ink-muted tabular-nums">
                {parcels}x de {formatCurrency(parsedAmount / parcels)} · uma por mês
              </span>
            )}
          </div>
        </div>
      )}
      {editing?.installment && (
        <p className="text-[12px] text-ink-faint mt-3">
          Parcela {editing.installment.index} de {editing.installment.count}. A alteração vale só
          para esta parcela.
        </p>
      )}
    </>
  )
}
