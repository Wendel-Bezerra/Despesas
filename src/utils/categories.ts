export interface Category {
  key: string
  label: string
  color: string
  soft: string
  icon: string
  /* Created by the user in Ajustes */
  custom?: boolean
}

/* What gets saved in Settings for a user-made category. */
export interface CustomCategory {
  key: string
  label: string
  color: string
  icon: string
}

/* Built-in expense catalogue. `key` is the slug used for matching, `label` is what
   gets stored on the transaction's `type` field. */
export const CATEGORIES: Category[] = [
  { key: 'moradia', label: 'Moradia', color: '#e0554c', soft: softOf('#e0554c'), icon: '⌂' },
  { key: 'alimentacao', label: 'Alimentação', color: '#ef8f4a', soft: softOf('#ef8f4a'), icon: '◉' },
  { key: 'transporte', label: 'Transporte', color: '#d9b23e', soft: softOf('#d9b23e'), icon: '▸' },
  { key: 'lazer', label: 'Lazer', color: '#b06fd6', soft: softOf('#b06fd6'), icon: '✦' },
  { key: 'saude', label: 'Saúde', color: '#4fb0a5', soft: softOf('#4fb0a5'), icon: '✚' },
  { key: 'educacao', label: 'Educação', color: '#3aa0d9', soft: softOf('#3aa0d9'), icon: '◆' },
  { key: 'outros', label: 'Outros', color: '#9aa0aa', soft: softOf('#9aa0aa'), icon: '•' },
]

/* Colours offered for a new category — distinct from the built-ins. */
export const CUSTOM_COLORS = [
  '#e46b9a',
  '#7a6ff0',
  '#2f9e8f',
  '#c98a2b',
  '#5b8def',
  '#8bb04a',
  '#d0643a',
  '#6b7a8f',
]

const OUTROS = CATEGORIES[CATEGORIES.length - 1]

/* Strip accents and case so 'Alimentação', 'alimentacao' and 'ALIMENTAÇÃO' all match. */
export const normalize = (s: string): string =>
  s.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().trim()

/* 'Pets & Cia' → 'pets-cia' */
export const slugify = (s: string): string =>
  normalize(s).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'categoria'

/* A light tint of a colour for chip backgrounds. Mixed into the surface colour, so the same tint
   reads as pastel on the light theme and as a dim wash on the dark one. */
export function softOf(color: string, pct = 14): string {
  return `color-mix(in srgb, ${color} ${pct}%, rgb(var(--surface)))`
}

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

/*
  The user's categories live in Settings, but categoryForType is called from pure helpers all over
  the app. The shell registers the current list here on every render, so lookups stay plain calls.
*/
let custom: Category[] = []
let hidden = new Set<string>()
let byKey = new Map<string, Category>(CATEGORIES.map((c) => [c.key, c]))

export const registerCategories = (list: CustomCategory[] = [], hiddenKeys: string[] = []) => {
  custom = list.map((c) => ({ ...c, soft: softOf(c.color), custom: true }))
  hidden = new Set(hiddenKeys)
  byKey = new Map([...CATEGORIES, ...custom].map((c) => [c.key, c]))
}

/* Every known category, hidden ones included — used to colour existing records. */
export const allCategories = (): Category[] => [...CATEGORIES.slice(0, -1), ...custom, OUTROS]

/* What the pickers offer: built-ins not hidden, the user's own, and "Outros" always last. */
export const activeCategories = (): Category[] =>
  allCategories().filter((c) => c.key === 'outros' || !hidden.has(c.key))

export const categoryForType = (type: string): Category => {
  const n = normalize(type)
  const direct = byKey.get(n) ?? byKey.get(slugify(type)) ?? byKey.get(ALIASES[n] ?? '')
  if (direct) return direct
  return custom.find((c) => normalize(c.label) === n) ?? OUTROS
}

export const categoryLabel = (key: string): string => byKey.get(key)?.label ?? OUTROS.label
