import { useState } from 'react'
import { MoneyInput } from './MoneyInput'
import { parseMoney } from '../utils/money'

interface Props {
  onAdd: (amount: number) => void
}

/* Records a realised yield on an investment — distinct from the projected `rate`. */
export function YieldInput({ onAdd }: Props) {
  const [open, setOpen] = useState(false)
  const [value, setValue] = useState('')

  const parsed = parseMoney(value)

  const submit = () => {
    if (!(parsed > 0)) return
    onAdd(parsed)
    setValue('')
    setOpen(false)
  }

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        title="Lançar rendimento recebido"
        className="press text-[11.5px] font-semibold text-money-invest hover:text-[#3f6fd6]"
      >
        + rendimento
      </button>
    )
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        submit()
      }}
      className="flex items-center gap-1.5"
    >
      <MoneyInput
        autoFocus
        value={value}
        onChange={setValue}
        onBlur={() => !value && setOpen(false)}
        onKeyDown={(e) => e.key === 'Escape' && setOpen(false)}
        placeholder="R$"
        aria-label="Rendimento recebido"
        className="w-24 border border-line-strong rounded-lg px-2 py-1 text-base sm:text-xs bg-[#fafaf8]
                   focus:border-money-invest transition-colors duration-150"
      />
      <button
        type="submit"
        disabled={!(parsed > 0)}
        className="press text-[11.5px] font-semibold text-money-in hover:text-[#188a52] disabled:opacity-40"
      >
        ok
      </button>
    </form>
  )
}
