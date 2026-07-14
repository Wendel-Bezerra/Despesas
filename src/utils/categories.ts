export interface Category {
  key: string
  label: string
  color: string
  soft: string
  icon: string
}

/* Fixed expense catalogue. `key` is the slug used for matching, `label` is what
   gets stored on the transaction's `type` field. */
export const CATEGORIES: Category[] = [
  { key: 'moradia', label: 'Moradia', color: '#e0554c', soft: '#fceceb', icon: '⌂' },
  { key: 'alimentacao', label: 'Alimentação', color: '#ef8f4a', soft: '#fdefe3', icon: '◉' },
  { key: 'transporte', label: 'Transporte', color: '#d9b23e', soft: '#faf3dd', icon: '▸' },
  { key: 'lazer', label: 'Lazer', color: '#b06fd6', soft: '#f4ebfa', icon: '✦' },
  { key: 'saude', label: 'Saúde', color: '#4fb0a5', soft: '#e6f5f2', icon: '✚' },
  { key: 'educacao', label: 'Educação', color: '#3aa0d9', soft: '#e4f2fa', icon: '◆' },
  { key: 'outros', label: 'Outros', color: '#9aa0aa', soft: '#f1f1ef', icon: '•' },
]

const OUTROS = CATEGORIES[CATEGORIES.length - 1]

/* Strip accents and case so 'Alimentação', 'alimentacao' and 'ALIMENTAÇÃO' all match. */
export const normalize = (s: string): string =>
  s.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().trim()

const BY_KEY = new Map(CATEGORIES.map((c) => [c.key, c]))

/* Free-text types from older records still need a colour and an icon. */
const ALIASES: Record<string, string> = {
  comida: 'alimentacao',
  mercado: 'alimentacao',
  supermercado: 'alimentacao',
  restaurante: 'alimentacao',
  ifood: 'alimentacao',
  aluguel: 'moradia',
  casa: 'moradia',
  contas: 'moradia',
  internet: 'moradia',
  carro: 'transporte',
  combustivel: 'transporte',
  gasolina: 'transporte',
  uber: 'transporte',
  entretenimento: 'lazer',
  farmacia: 'saude',
  itens: 'outros',
  outro: 'outros',
}

export const categoryForType = (type: string): Category => {
  const slug = normalize(type)
  return BY_KEY.get(slug) ?? BY_KEY.get(ALIASES[slug] ?? '') ?? OUTROS
}
