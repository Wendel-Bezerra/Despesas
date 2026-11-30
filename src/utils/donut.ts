export interface Slice {
  value: number
  color: string
}

/* Builds the conic-gradient string that paints a donut ring. */
export const conicGradient = (slices: Slice[]): string => {
  const total = slices.reduce((s, i) => s + i.value, 0)
  if (total <= 0) return 'rgb(var(--track))'

  let acc = 0
  const parts = slices.map((slice) => {
    const start = (acc / total) * 100
    acc += slice.value
    const end = (acc / total) * 100
    return `${slice.color} ${start.toFixed(2)}% ${end.toFixed(2)}%`
  })

  return `conic-gradient(${parts.join(',')})`
}
