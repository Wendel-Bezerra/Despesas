import { conicGradient, type Slice } from '../utils/donut'

interface Props {
  slices: Slice[]
  size: number
  /* Ring thickness — the white hole is inset by this much */
  inset: number
  caption: string
  value: string
  valueColor: string
}

export function Donut({ slices, size, inset, caption, value, valueColor }: Props) {
  return (
    <div className="relative flex-none" style={{ width: size, height: size }}>
      {/* Only the ring turns in; the label in the hole stays put and readable. */}
      <div
        className="donut-in w-full h-full rounded-full"
        style={{ background: conicGradient(slices) }}
      />
      <div
        className="absolute bg-surface rounded-full flex flex-col items-center justify-center"
        style={{ inset }}
      >
        <span className="text-[11px] text-ink-faint">{caption}</span>
        <span
          className="font-display font-semibold text-xl tracking-[-0.02em]"
          style={{ color: valueColor }}
        >
          {value}
        </span>
      </div>
    </div>
  )
}
