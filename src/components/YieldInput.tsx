import { useEffect, useRef, useState, type FormEvent } from 'react'

interface Props {
  onSubmit: (amount: number) => void
  onClose: () => void
}

export function YieldInput({ onSubmit, onClose }: Props) {
  const [value, setValue] = useState('')
  const [error, setError] = useState<string | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    const t = setTimeout(() => inputRef.current?.focus(), 80)
    return () => clearTimeout(t)
  }, [])

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    const parsed = parseFloat(value.replace(',', '.'))
    if (Number.isNaN(parsed) || parsed === 0) {
      setError('Informe um valor diferente de zero.')
      return
    }
    onSubmit(parsed)
  }

  return (
    <div className="fade-in-down px-6 pt-1 pb-4 sm:pl-20">
      <form onSubmit={handleSubmit} className="flex items-center gap-2">
        <div className="flex-1 relative">
          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs text-amber/50 pointer-events-none">
            R$
          </span>
          <input
            ref={inputRef}
            type="number"
            step="0.01"
            value={value}
            onChange={(e) => setValue(e.target.value)}
            placeholder="Valor do rendimento"
            className="w-full bg-mirage-800/60 border border-amber/20 rounded-lg pl-9 pr-3 py-2 text-sm text-amber placeholder:text-amber/40 focus:outline-none focus:border-amber focus:ring-2 focus:ring-amber/25 transition-[border-color,box-shadow] duration-150 ease-out-expo"
            inputMode="decimal"
            onKeyDown={(e) => {
              if (e.key === 'Escape') onClose()
            }}
          />
        </div>
        <button
          type="submit"
          className="px-3 py-2 rounded-lg text-sm font-semibold bg-amber text-mirage hover:bg-amber-300 active:scale-[0.97] transition-[transform,background-color] duration-150 ease-out-expo"
        >
          Adicionar
        </button>
        <button
          type="button"
          onClick={onClose}
          className="p-2 rounded-lg text-amber/50 hover:text-amber hover:bg-amber/10 active:scale-[0.94] transition-[transform,color,background-color] duration-150 ease-out-expo"
          aria-label="Cancelar"
        >
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none"
               stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
               className="w-4 h-4">
            <path d="M18 6L6 18M6 6l12 12" />
          </svg>
        </button>
      </form>
      {error && (
        <p className="mt-2 text-xs text-red-200/90 bg-red-500/10 border border-red-400/30 rounded-md px-2 py-1">
          {error}
        </p>
      )}
    </div>
  )
}
