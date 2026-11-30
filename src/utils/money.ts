/* Reads what a person types in a BRL field.
   With a comma, it's pt-BR ('1.234,56'). Without one, a lone dot is the decimal ('45.90')
   and several dots are thousands ('1.234.567'). Returns NaN when it isn't a number. */
export const parseMoney = (raw: string): number => {
  const s = raw.replace(/[^\d.,-]/g, '')
  if (!s) return Number.NaN
  let normalized: string
  if (s.includes(',')) {
    normalized = s.replace(/\./g, '').replace(',', '.')
  } else if ((s.match(/\./g) ?? []).length > 1) {
    normalized = s.replace(/\./g, '')
  } else {
    normalized = s
  }
  if (!/^-?\d*\.?\d*$/.test(normalized)) return Number.NaN
  const n = Number.parseFloat(normalized)
  return Number.isFinite(n) ? Math.round(n * 100) / 100 : Number.NaN
}

/* 1234.5 → '1.234,50' — what the field shows after blur. */
export const formatMoneyInput = (n: number): string =>
  new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(n)

/* Lets through only what can be part of a BRL amount while typing. */
export const sanitizeMoneyTyping = (raw: string): string => raw.replace(/[^\d.,]/g, '')
