import { activeCategories, normalize } from './categories'
import { parseMoney } from './money'

/* One line of a bank or card statement. `amount` is always positive; `isIncome` says the sign. */
export interface StatementRow {
  date: string
  description: string
  amount: number
  isIncome: boolean
}

const pad = (n: number) => String(n).padStart(2, '0')

/* '05/11/2026', '2026-11-05', or OFX's '20261105120000' with a timezone suffix → '2026-11-05'. */
export const parseDate = (raw: string): string | null => {
  const s = raw.trim()
  let m = s.match(/^(\d{4})-(\d{2})-(\d{2})/)
  if (m) return `${m[1]}-${m[2]}-${m[3]}`
  m = s.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{2,4})/)
  if (m) {
    const y = m[3].length === 2 ? `20${m[3]}` : m[3]
    return `${y}-${pad(Number(m[2]))}-${pad(Number(m[1]))}`
  }
  m = s.match(/^(\d{4})(\d{2})(\d{2})/)
  if (m) return `${m[1]}-${m[2]}-${m[3]}`
  return null
}

/* '-1.234,56', '45.90', 'R$ 12,00', '-R$ 3,50' → signed number. */
const parseSigned = (raw: string): number => {
  const negative = /^\s*-|-\s*$|\(.*\)/.test(raw) || /^\s*R?\$?\s*-/.test(raw)
  const n = parseMoney(raw.replace(/-/g, ''))
  return Number.isFinite(n) ? (negative ? -n : n) : Number.NaN
}

const parseOFX = (text: string): Array<{ date: string; description: string; value: number }> => {
  const out: Array<{ date: string; description: string; value: number }> = []
  const tag = (block: string, name: string) =>
    block.match(new RegExp(`<${name}>([^<\\r\\n]*)`, 'i'))?.[1]?.trim() ?? ''
  for (const block of text.split(/<STMTTRN>/i).slice(1)) {
    const date = parseDate(tag(block, 'DTPOSTED'))
    const value = Number.parseFloat(tag(block, 'TRNAMT').replace(',', '.'))
    const description = tag(block, 'MEMO') || tag(block, 'NAME') || 'Lançamento'
    if (date && Number.isFinite(value)) out.push({ date, description, value })
  }
  return out
}

/* Splits one CSV line, honouring quotes. */
const splitLine = (line: string, delim: string): string[] => {
  const cells: string[] = []
  let cur = ''
  let quoted = false
  for (let i = 0; i < line.length; i++) {
    const ch = line[i]
    if (ch === '"') {
      if (quoted && line[i + 1] === '"') {
        cur += '"'
        i++
      } else quoted = !quoted
    } else if (ch === delim && !quoted) {
      cells.push(cur)
      cur = ''
    } else cur += ch
  }
  cells.push(cur)
  return cells.map((c) => c.trim())
}

const findColumn = (header: string[], names: string[]) =>
  header.findIndex((h) => names.some((n) => normalize(h).includes(n)))

const parseCSV = (text: string): Array<{ date: string; description: string; value: number }> => {
  const lines = text
    .replace(/^﻿/, '')
    .split(/\r?\n/)
    .filter((l) => l.trim() && !/^sep=/i.test(l))
  if (lines.length < 2) return []
  const delim = (lines[0].match(/;/g) ?? []).length >= (lines[0].match(/,/g) ?? []).length ? ';' : ','
  const header = splitLine(lines[0], delim)
  const dateCol = findColumn(header, ['data', 'date', 'dt'])
  const descCol = findColumn(header, ['descri', 'title', 'titulo', 'histor', 'estabelec', 'memo', 'lancamento'])
  const valueCol = findColumn(header, ['valor', 'amount', 'value', 'quantia'])
  if (dateCol < 0 || valueCol < 0) throw new Error('Não achei as colunas de data e valor no CSV')
  const out: Array<{ date: string; description: string; value: number }> = []
  for (const line of lines.slice(1)) {
    const cells = splitLine(line, delim)
    const date = parseDate(cells[dateCol] ?? '')
    const value = parseSigned(cells[valueCol] ?? '')
    if (!date || !Number.isFinite(value) || value === 0) continue
    out.push({ date, description: (descCol >= 0 ? cells[descCol] : '') || 'Lançamento', value })
  }
  return out
}

/*
  Bank statements write spending as negative numbers; card statements (Nubank's CSV, for one) list
  purchases as positive. If anything is negative, negatives are expenses; otherwise all of it is.
*/
export const parseStatement = (text: string, filename = ''): StatementRow[] => {
  const isOFX = /\.ofx$/i.test(filename) || /<OFX>|<STMTTRN>/i.test(text)
  const raw = isOFX ? parseOFX(text) : parseCSV(text)
  if (raw.length === 0) throw new Error('Nenhum lançamento encontrado no arquivo')
  const anyNegative = raw.some((r) => r.value < 0)
  return raw.map((r) => ({
    date: r.date,
    description: r.description.replace(/\s+/g, ' ').slice(0, 80),
    amount: Math.abs(r.value),
    isIncome: anyNegative ? r.value > 0 : false,
  }))
}

/* Words seen on Brazilian statements → built-in category. */
const KEYWORDS: Array<[string, string[]]> = [
  ['alimentacao', ['ifood', 'mercado', 'supermerc', 'padaria', 'restaur', 'lanch', 'pizz', 'burger', 'acougue', 'hortifruti', 'atacad', 'assai', 'carrefour', 'pao de acucar', 'rappi', 'cafe']],
  ['transporte', ['uber', '99app', '99 ', 'posto', 'combust', 'shell', 'ipiranga', 'petrobras', 'estacion', 'pedagio', 'sem parar', 'metro', 'onibus', 'cabify']],
  ['saude', ['farmac', 'droga', 'raia', 'pacheco', 'hospital', 'clinic', 'laborat', 'dentist', 'unimed', 'amil', 'academia', 'smartfit']],
  ['lazer', ['netflix', 'spotify', 'cinema', 'ingresso', 'disney', 'prime video', 'hbo', 'steam', 'playstation', 'xbox', 'bar ', 'show']],
  ['moradia', ['aluguel', 'condominio', 'energia', 'enel', 'cemig', 'light', 'sabesp', 'agua', 'internet', 'claro', 'vivo', 'tim ', 'oi ', 'gas ', 'iptu']],
  ['educacao', ['escola', 'curso', 'faculdade', 'udemy', 'alura', 'livrar', 'mensalidade']],
]

/* Best-guess category key for a statement line; the user's own category names win. */
export const guessCategory = (description: string): string => {
  const d = ` ${normalize(description)} `
  const own = activeCategories().find((c) => c.custom && d.includes(normalize(c.label)))
  if (own) return own.key
  for (const [key, words] of KEYWORDS) if (words.some((w) => d.includes(w))) return key
  return 'outros'
}
