import { exportTransactions } from '../utils/export'
import type { Transaction } from '../types'

interface Props {
  items: Transaction[]
  filenamePrefix: string
}

export function ExportButton({ items, filenamePrefix }: Props) {
  const disabled = items.length === 0

  return (
    <div className="flex items-center gap-2">
      {(['csv', 'json'] as const).map((format) => (
        <button
          key={format}
          type="button"
          disabled={disabled}
          onClick={() => exportTransactions(items, format, filenamePrefix)}
          title={
            disabled
              ? 'Nada para exportar'
              : `Exportar ${items.length} ${items.length === 1 ? 'registro' : 'registros'} em ${format.toUpperCase()}`
          }
          className="border border-line-strong rounded-[9px] px-3 py-[7px] text-[12.5px] font-medium
                     text-ink-muted bg-white hover:text-ink hover:border-[#d8d7d0]
                     transition-colors duration-150
                     disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:text-ink-muted
                     disabled:hover:border-line-strong"
        >
          {format.toUpperCase()}
        </button>
      ))}
    </div>
  )
}
