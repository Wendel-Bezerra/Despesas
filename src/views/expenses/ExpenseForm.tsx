import { MoneyInput } from '../../components/MoneyInput'
import { CategoryChips, DescriptionField, PaymentChips } from '../../components/ExpenseFields'
import { formatCurrencyShort } from '../../utils/format'
import { ExpensePaymentFields } from './ExpensePaymentFields'
import type { ExpenseFormState } from './useExpenseForm'

export function ExpenseForm({ form }: { form: ExpenseFormState }) {
  const { editing, description, setDescription, amount, setAmount, date, setDate } = form
  const { category, setCategory, method, setMethod, parcels, fill, allExpenses } = form
  const { descRef, formRef, canSubmit, limit, isSplit, afterThis, resetForm, submit } = form

  return (
    <form
      ref={formRef}
      onSubmit={(e) => {
        e.preventDefault()
        submit()
      }}
      onKeyDown={(e) => e.key === 'Escape' && editing && resetForm()}
      className="card p-5 sm:p-6 lg:sticky lg:top-0"
    >
      <div className="flex items-baseline justify-between mb-[18px]">
        <h3 className="card-title">{editing ? 'Editar despesa' : 'Adicionar despesa'}</h3>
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

      <label className="field-label" htmlFor="desc">
        Descrição
      </label>
      <DescriptionField
        id="desc"
        inputRef={descRef}
        value={description}
        onChange={setDescription}
        /* An edit keeps the record's own category and payment. */
        onResolve={(d) => !editing && fill.resolve(d)}
        expenses={allExpenses}
        placeholder="Ex: Mercado da semana"
      />

      <div className="flex gap-2.5 mt-3.5">
        <div className="flex-1 min-w-0">
          <label className="field-label" htmlFor="amount">
            {isSplit ? 'Valor total (R$)' : 'Valor (R$)'}
          </label>
          <MoneyInput id="amount" value={amount} onChange={setAmount} placeholder="0,00" />
        </div>
        <div className="flex-1 min-w-0">
          <label className="field-label" htmlFor="date">
            Data
          </label>
          <input
            id="date"
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="field"
          />
        </div>
      </div>

      <label className="field-label mt-3.5">Forma de pagamento</label>
      <PaymentChips
        value={method}
        onChange={(m) => {
          fill.touch('method')
          setMethod(m)
        }}
      />

      <ExpensePaymentFields form={form} />

      <label className="field-label mt-3.5">Categoria</label>
      <CategoryChips
        value={category}
        onChange={(k) => {
          fill.touch('category')
          setCategory(k)
        }}
      />

      {limit > 0 && (
        <p
          className={`text-[12px] mt-2.5 tabular-nums ${
            afterThis > limit ? 'text-money-out font-semibold' : 'text-ink-faint'
          }`}
        >
          {afterThis > limit
            ? `Passa do orçamento em ${formatCurrencyShort(afterThis - limit)}`
            : `Restam ${formatCurrencyShort(limit - afterThis)} de ${formatCurrencyShort(limit)} nesta categoria`}
        </p>
      )}

      <button
        type="submit"
        disabled={!canSubmit}
        className="press w-full mt-5 bg-money-out hover:bg-money-out/90 text-white rounded-[11px] py-[13px]
                   text-sm font-semibold
                   disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-money-out"
      >
        {editing ? 'Salvar alteração' : isSplit ? `Parcelar em ${parcels}x` : 'Registrar despesa'}
      </button>
    </form>
  )
}
