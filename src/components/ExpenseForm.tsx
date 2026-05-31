import { useState, type FormEvent } from 'react'
import type { Transaction, TransactionKind } from '../types'

interface Props {
  kind: TransactionKind
  title: string
  typeLabel: string
  typePlaceholder: string
  suggestions: string[]
  showDescription?: boolean
  onAdd: (transaction: Transaction) => void
}

export function ExpenseForm({
  kind,
  title,
  typeLabel,
  typePlaceholder,
  suggestions,
  showDescription = false,
  onAdd,
}: Props) {
  const [type, setType] = useState('')
  const [amount, setAmount] = useState('')
  const [description, setDescription] = useState('')
  const [error, setError] = useState<string | null>(null)

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    const trimmedType = type.trim()
    const trimmedDesc = description.trim()
    const parsed = parseFloat(amount.replace(',', '.'))

    if (!trimmedType) {
      setError(`Informe o ${typeLabel.toLowerCase()}.`)
      return
    }
    if (Number.isNaN(parsed) || parsed <= 0) {
      setError('Informe um valor numérico maior que zero.')
      return
    }

    onAdd({
      id: crypto.randomUUID(),
      kind,
      type: trimmedType,
      amount: parsed,
      createdAt: new Date().toISOString(),
      ...(trimmedDesc ? { description: trimmedDesc } : {}),
    })
    setType('')
    setAmount('')
    setDescription('')
    setError(null)
  }

  const datalistId = `suggestions-${kind}`

  return (
    <section className="card p-6 sm:p-8 mb-8">
      <h2 className="text-lg font-semibold text-amber mb-5">{title}</h2>
      <form onSubmit={handleSubmit}>
        <div className="grid gap-4 sm:grid-cols-[1fr_180px_auto] sm:items-end">
          <div>
            <label
              htmlFor={`type-${kind}`}
              className="block text-xs uppercase tracking-wider text-amber/60 mb-2"
            >
              {typeLabel}
            </label>
            <input
              id={`type-${kind}`}
              list={datalistId}
              type="text"
              value={type}
              onChange={(e) => setType(e.target.value)}
              placeholder={typePlaceholder}
              className="input-base"
              autoComplete="off"
            />
            <datalist id={datalistId}>
              {suggestions.map((s) => (
                <option key={s} value={s} />
              ))}
            </datalist>
          </div>

          <div>
            <label
              htmlFor={`amount-${kind}`}
              className="block text-xs uppercase tracking-wider text-amber/60 mb-2"
            >
              Valor (R$)
            </label>
            <input
              id={`amount-${kind}`}
              type="number"
              step="0.01"
              min="0"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="0,00"
              className="input-base"
              inputMode="decimal"
            />
          </div>

          <button type="submit" className="btn-primary h-[50px] sm:w-auto w-full">
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none"
                 stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"
                 className="w-5 h-5">
              <path d="M12 5v14M5 12h14" />
            </svg>
            Adicionar
          </button>
        </div>

        {showDescription && (
          <div className="mt-4">
            <label
              htmlFor={`description-${kind}`}
              className="block text-xs uppercase tracking-wider text-amber/60 mb-2"
            >
              Descrição <span className="text-amber/40 normal-case tracking-normal">(opcional)</span>
            </label>
            <input
              id={`description-${kind}`}
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Ex: Almoço no restaurante japonês"
              className="input-base"
              maxLength={120}
              autoComplete="off"
            />
          </div>
        )}
      </form>

      {error && (
        <p className="mt-3 text-sm text-red-200/90 bg-red-500/10 border border-red-400/30 rounded-lg px-3 py-2">
          {error}
        </p>
      )}
    </section>
  )
}
