import { useEffect, useRef, useState } from 'react'
import type { Transaction, ExportFormat } from '../types'
import { exportTransactions } from '../utils/export'

interface Props {
  items: Transaction[]
  filenamePrefix: string
}

export function ExportButton({ items, filenamePrefix }: Props) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  const disabled = items.length === 0

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [])

  const handleExport = (format: ExportFormat) => {
    exportTransactions(items, format, filenamePrefix)
    setOpen(false)
  }

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        disabled={disabled}
        className="btn-ghost w-full sm:w-auto"
        aria-haspopup="menu"
        aria-expanded={open}
      >
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none"
             stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
             className="w-5 h-5">
          <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3" />
        </svg>
        Exportar Dados
      </button>

      {open && !disabled && (
        <div
          role="menu"
          className="popover-enter absolute right-0 mt-2 w-44 card border border-amber/25 overflow-hidden z-10 shadow-xl"
        >
          <button
            role="menuitem"
            onClick={() => handleExport('csv')}
            className="w-full text-left px-4 py-3 text-sm text-amber hover:bg-amber/10 transition-colors duration-150 flex items-center justify-between"
          >
            <span>Como CSV</span>
            <span className="text-xs text-amber/50">.csv</span>
          </button>
          <button
            role="menuitem"
            onClick={() => handleExport('json')}
            className="w-full text-left px-4 py-3 text-sm text-amber hover:bg-amber/10 transition-colors duration-150 flex items-center justify-between border-t border-amber/10"
          >
            <span>Como JSON</span>
            <span className="text-xs text-amber/50">.json</span>
          </button>
        </div>
      )}
    </div>
  )
}
