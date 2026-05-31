/**
 * Curated category palette — 12 muted/smoky tones designed to coexist
 * on the Blue Mirage base. Distinct but harmonious, never rainbow.
 */
const CATEGORY_PALETTE = [
  '#E0B583', // amber smoke (keystone)
  '#A8C09A', // sage
  '#E89B7C', // coral
  '#B5A7D4', // lavender
  '#7FB8B5', // teal
  '#D89BAA', // dusty rose
  '#D4C26A', // mustard
  '#8FB4D4', // sky
  '#C9856B', // terracotta
  '#9BCEC2', // mint
  '#C5A3B5', // mauve
  '#B8C46E', // olive
] as const

/* djb2-style hash — stable assignment per category name */
const hash = (str: string): number => {
  let h = 5381
  for (let i = 0; i < str.length; i++) {
    h = ((h << 5) + h + str.charCodeAt(i)) | 0
  }
  return Math.abs(h)
}

export const getCategoryColor = (type: string): string =>
  CATEGORY_PALETTE[hash(type.trim().toLowerCase()) % CATEGORY_PALETTE.length]
