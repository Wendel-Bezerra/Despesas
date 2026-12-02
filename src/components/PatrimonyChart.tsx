import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { EmptyState } from './EmptyState'
import { formatCurrency } from '../utils/format'
import { formatMonthLabel, formatMonthShort } from '../utils/months'
import type { PatrimonyPoint } from '../utils/projection'

/* 'R$ 1,5 mil' — axis ticks have no room for the full number. */
const compact = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL',
  notation: 'compact',
  maximumFractionDigits: 1,
})
export const formatCurrencyCompact = (n: number): string => compact.format(n)

export interface AreaPoint {
  /* Short x-axis label ('Jan') and the full one for the tooltip and the table */
  label: string
  title: string
  /* Lower layer, and what sits on top of it */
  base: number
  extra: number
}

interface AreaChartProps {
  points: AreaPoint[]
  baseName: string
  extraName: string
  totalName: string
  /* Header of the first column of the screen-reader table */
  rowName: string
  ariaLabel: string
  height?: number
}

const BASE = 'rgb(var(--invest))'
const EXTRA = 'rgb(var(--in))'

/* Round the top of the scale up to 1, 2, 2.5 or 5 × 10ⁿ steps so ticks are clean numbers. */
const niceScale = (max: number, ticks = 4): { top: number; step: number } => {
  if (!(max > 0)) return { top: 1, step: 1 }
  const raw = max / ticks
  const pow = Math.pow(10, Math.floor(Math.log10(raw)))
  const step = ([1, 2, 2.5, 5, 10].find((m) => m * pow >= raw) ?? 10) * pow
  return { top: Math.ceil(max / step) * step, step }
}

/* The SVG is drawn at the real pixel width, so labels keep their size on a phone. */
const useWidth = (): [React.RefObject<HTMLDivElement>, number] => {
  const ref = useRef<HTMLDivElement>(null)
  const [width, setWidth] = useState(0)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    setWidth(el.clientWidth)
    if (typeof ResizeObserver === 'undefined') return
    const ro = new ResizeObserver(([entry]) => setWidth(Math.round(entry.contentRect.width)))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  return [ref, width]
}

/* Two stacked layers over time. Dependency-free; hover, tap or arrow keys show one point. */
export function StackedAreaChart({
  points,
  baseName,
  extraName,
  totalName,
  rowName,
  ariaLabel,
  height = 220,
}: AreaChartProps) {
  const [wrapRef, width] = useWidth()
  const [active, setActive] = useState<number | null>(null)
  const clipId = useId()
  const n = points.length

  const pad = { top: 12, right: 18, bottom: 26, left: 62 }
  const plotW = Math.max(0, width - pad.left - pad.right)
  const plotH = height - pad.top - pad.bottom

  const geo = useMemo(() => {
    const totals = points.map((p) => p.base + p.extra)
    const { top, step } = niceScale(Math.max(0, ...totals, ...points.map((p) => p.base)))
    const x = (i: number) => pad.left + (n > 1 ? (i / (n - 1)) * plotW : plotW / 2)
    const y = (v: number) => pad.top + plotH - (Math.max(0, v) / top) * plotH
    const line = (vals: number[]) =>
      vals.map((v, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join('')
    const bases = points.map((p) => p.base)
    const floor = pad.top + plotH
    const back = (vals: number[]) =>
      vals
        .map((v, i) => `L${x(i).toFixed(1)},${y(v).toFixed(1)}`)
        .reverse()
        .join('')
    const ticks: number[] = []
    for (let v = 0; v <= top + step / 2; v += step) ticks.push(v)
    return {
      x,
      y,
      totals,
      ticks,
      baseLine: line(bases),
      totalLine: line(totals),
      baseArea: `${line(bases)}L${x(n - 1).toFixed(1)},${floor}L${x(0).toFixed(1)},${floor}Z`,
      extraArea: `${line(totals)}${back(bases)}Z`,
    }
  }, [points, plotW, plotH])

  /* As many x labels as fit, counted back from the last point so "now" is always labelled. */
  const labelStep = Math.max(1, Math.ceil(n / Math.max(2, Math.floor(plotW / 46))))
  const showLabel = (i: number) => (n - 1 - i) % labelStep === 0

  const pick = (clientX: number) => {
    const el = wrapRef.current
    if (!el || n === 0 || plotW <= 0) return
    const px = clientX - el.getBoundingClientRect().left - pad.left
    setActive(Math.max(0, Math.min(n - 1, Math.round((px / plotW) * (n - 1)))))
  }

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') return setActive(null)
    const delta = e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowRight' ? 1 : 0
    if (!delta) return
    e.preventDefault()
    setActive((a) => Math.max(0, Math.min(n - 1, (a ?? (delta > 0 ? -1 : n)) + delta)))
  }

  const point = active !== null ? points[active] : null
  /* Keep the tooltip inside the card: it follows the crosshair but never hangs off an edge. */
  const TIP_W = 168
  const tipLeft =
    active !== null ? Math.max(0, Math.min(width - TIP_W, geo.x(active) - TIP_W / 2)) : 0

  return (
    <div>
      <div className="flex flex-wrap gap-x-4 gap-y-1 mb-3 text-[12.5px] text-ink-muted">
        <span className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-[3px]" style={{ background: BASE }} />
          {baseName}
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-[3px]" style={{ background: EXTRA }} />
          {extraName}
        </span>
      </div>

      <div
        ref={wrapRef}
        className="relative select-none rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-money-invest/50"
        style={{ height, touchAction: 'pan-y' }}
        tabIndex={0}
        role="group"
        aria-label={`${ariaLabel} Use as setas esquerda e direita para percorrer os pontos.`}
        onKeyDown={onKeyDown}
        onBlur={() => setActive(null)}
        onPointerDown={(e) => pick(e.clientX)}
        onPointerMove={(e) => pick(e.clientX)}
        onPointerLeave={(e) => e.pointerType === 'mouse' && setActive(null)}
      >
        {/* Scoped here because the reveal only exists for this chart. */}
        <style>{`
          @keyframes areaReveal { from { clip-path: inset(0 100% 0 0); } to { clip-path: inset(0 0 0 0); } }
          .area-reveal { animation: areaReveal 700ms cubic-bezier(0.23, 1, 0.32, 1) both; }
          @media (prefers-reduced-motion: reduce) { .area-reveal { animation: none; } }
        `}</style>

        {width > 0 && n > 0 && (
          <svg width={width} height={height} role="img" aria-label={ariaLabel} className="block">
            <defs>
              <clipPath id={clipId}>
                <rect x={pad.left} y={0} width={plotW} height={pad.top + plotH} />
              </clipPath>
            </defs>

            {geo.ticks.map((v) => (
              <g key={v}>
                <line
                  x1={pad.left}
                  x2={pad.left + plotW}
                  y1={geo.y(v)}
                  y2={geo.y(v)}
                  stroke="rgb(var(--line))"
                  strokeWidth={1}
                />
                <text
                  x={pad.left - 8}
                  y={geo.y(v)}
                  textAnchor="end"
                  dominantBaseline="middle"
                  fontSize={10.5}
                  fill="rgb(var(--ink-faint))"
                  style={{ fontVariantNumeric: 'tabular-nums' }}
                >
                  {formatCurrencyCompact(v)}
                </text>
              </g>
            ))}

            {points.map(
              (p, i) =>
                showLabel(i) && (
                  <text
                    key={i}
                    x={geo.x(i)}
                    y={height - 7}
                    textAnchor="middle"
                    fontSize={10.5}
                    fill="rgb(var(--ink-faint))"
                  >
                    {p.label}
                  </text>
                ),
            )}

            {/* Keyed by size so the reveal replays when the series changes shape, not on hover. */}
            <g key={n} className="area-reveal" clipPath={`url(#${clipId})`}>
              <path d={geo.baseArea} fill={BASE} fillOpacity={0.2} />
              <path d={geo.extraArea} fill={EXTRA} fillOpacity={0.28} />
              <path d={geo.baseLine} fill="none" stroke={BASE} strokeWidth={2} strokeLinejoin="round" />
              <path d={geo.totalLine} fill="none" stroke={EXTRA} strokeWidth={2} strokeLinejoin="round" />
            </g>

            {active !== null && point && (
              <g pointerEvents="none">
                <line
                  x1={geo.x(active)}
                  x2={geo.x(active)}
                  y1={pad.top}
                  y2={pad.top + plotH}
                  stroke="rgb(var(--line-hover))"
                  strokeWidth={1}
                />
                <circle
                  cx={geo.x(active)}
                  cy={geo.y(point.base)}
                  r={4.5}
                  fill={BASE}
                  stroke="rgb(var(--surface))"
                  strokeWidth={2}
                />
                <circle
                  cx={geo.x(active)}
                  cy={geo.y(geo.totals[active])}
                  r={4.5}
                  fill={EXTRA}
                  stroke="rgb(var(--surface))"
                  strokeWidth={2}
                />
              </g>
            )}
          </svg>
        )}

        {point && active !== null && (
          <div
            aria-hidden="true"
            className="absolute top-0 pointer-events-none rounded-[10px] border border-line bg-surface
                       shadow-lg px-3 py-2 text-[12px] animate-fade-up"
            style={{ left: tipLeft, width: TIP_W }}
          >
            <div className="font-semibold text-ink capitalize mb-1">{point.title}</div>
            <TipRow color={BASE} name={baseName} value={point.base} />
            <TipRow color={EXTRA} name={extraName} value={point.extra} />
            <div className="flex justify-between gap-2 mt-1 pt-1 border-t border-line-soft">
              <span className="text-ink-muted">{totalName}</span>
              <span className="font-semibold text-ink tabular-nums">
                {formatCurrency(point.base + point.extra)}
              </span>
            </div>
          </div>
        )}
      </div>

      {/* sr-only on a wrapper: a table ignores width: 1px and would widen the page */}
      <div className="sr-only">
        <table>
          <caption>{ariaLabel}</caption>
          <thead>
            <tr>
              <th scope="col">{rowName}</th>
              <th scope="col">{baseName}</th>
              <th scope="col">{extraName}</th>
              <th scope="col">{totalName}</th>
            </tr>
          </thead>
          <tbody>
            {points.map((p, i) => (
              <tr key={i}>
                <th scope="row">{p.title}</th>
                <td>{formatCurrency(p.base)}</td>
                <td>{formatCurrency(p.extra)}</td>
                <td>{formatCurrency(p.base + p.extra)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

function TipRow({ color, name, value }: { color: string; name: string; value: number }) {
  return (
    <div className="flex items-center justify-between gap-2">
      <span className="flex items-center gap-1.5 text-ink-muted min-w-0">
        <span className="w-2 h-2 rounded-[2px] flex-none" style={{ background: color }} />
        <span className="truncate">{name}</span>
      </span>
      <span className="text-ink tabular-nums">{formatCurrency(value)}</span>
    </div>
  )
}

/* "Evolução do patrimônio": invested balance month by month, split into aportado and rendimento. */
export function PatrimonyChart({ history }: { history: PatrimonyPoint[] }) {
  const points = useMemo<AreaPoint[]>(
    () =>
      history.map((p, i) => ({
        /* January (and the first point) carry the year so a long history stays readable. */
        label:
          i === 0 || p.month.endsWith('-01')
            ? `${formatMonthShort(p.month)} ${p.month.slice(2, 4)}`
            : formatMonthShort(p.month),
        title: formatMonthLabel(p.month),
        base: p.contributed,
        extra: p.yields,
      })),
    [history],
  )
  const first = history[0]
  const last = history[history.length - 1]

  return (
    <div className="card p-5 sm:p-6">
      <h3 className="card-title mb-1">Evolução do patrimônio</h3>
      <p className="text-[12.5px] text-ink-faint mb-4">
        Saldo investido no fim de cada mês: o que você aportou e o que rendeu
      </p>

      {history.length < 2 ? (
        <EmptyState
          title="Ainda não há histórico"
          subtitle="O gráfico aparece quando a carteira tiver pelo menos dois meses. Feche o mês para ver a evolução."
        />
      ) : (
        <StackedAreaChart
          points={points}
          baseName="Aportado"
          extraName="Rendimento"
          totalName="Saldo"
          rowName="Mês"
          ariaLabel={`Evolução do patrimônio de ${formatMonthLabel(first.month)} a ${formatMonthLabel(
            last.month,
          )}: saldo de ${formatCurrency(first.total)} para ${formatCurrency(
            last.total,
          )}, sendo ${formatCurrency(last.contributed)} aportados e ${formatCurrency(
            last.yields,
          )} de rendimento.`}
        />
      )}
    </div>
  )
}
