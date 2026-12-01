import type { Transaction, ExportFormat } from '../types'
import { paymentLabel } from './payment'
import { getYieldTotal, getTotalValue } from './totals'

export const downloadFile = (content: string, filename: string, mime: string) => {
  const blob = new Blob([content], { type: mime })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}

/* Format a decimal for Excel pt-BR: 45.9 → "45,90" */
const ptBRNumber = (n: number): string => n.toFixed(2).replace('.', ',')

/* CSV pt-BR: ';' delimiter, ',' decimal, CRLF, BOM, all fields quoted to avoid edge cases */
export const toCSV = (items: Transaction[]): string => {
  const DELIM = ';'
  const EOL = '\r\n'
  const escape = (v: string) => `"${v.replace(/"/g, '""')}"`

  const header = ['id', 'tipo', 'categoria', 'descricao', 'valor', 'rendimentos', 'total', 'criado_em', 'pagamento']
  const rows = items.map((t) =>
    [
      escape(t.id),
      escape(t.kind),
      escape(t.type),
      escape(t.description ?? ''),
      ptBRNumber(t.amount),
      ptBRNumber(getYieldTotal(t)),
      ptBRNumber(getTotalValue(t)),
      escape(t.createdAt),
      escape(paymentLabel(t)),
    ].join(DELIM),
  )

  /* 'sep=;' hint helps Excel auto-detect the delimiter even when locale differs */
  return ['sep=;', header.join(DELIM), ...rows].join(EOL)
}

export const exportTransactions = (
  items: Transaction[],
  format: ExportFormat,
  filenamePrefix: string,
): void => {
  const timestamp = new Date().toISOString().slice(0, 10)
  if (format === 'csv') {
    const csv = '﻿' + toCSV(items)
    downloadFile(csv, `${filenamePrefix}-${timestamp}.csv`, 'text/csv;charset=utf-8')
  } else {
    downloadFile(
      JSON.stringify(items, null, 2),
      `${filenamePrefix}-${timestamp}.json`,
      'application/json;charset=utf-8',
    )
  }
}
