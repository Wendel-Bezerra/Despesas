import { useLayoutEffect, useRef } from 'react'

const DURATION = 300

/* Same shape as --ease-out: most of the distance is covered early, then it settles. */
const easeOut = (t: number) => 1 - Math.pow(1 - t, 4)

const reducedMotion = () =>
  typeof window.matchMedia === 'function' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches

interface Props {
  /* The number being shown */
  value: number
  /* The finished text — what React renders and what the count lands on */
  text: string
  format: (n: number) => string
}

/*
 * Counts from the previous number to the new one (from zero on first show). The frames are written
 * straight to the text node, so a count never re-renders React, and an unchanged value — every
 * Firestore snapshot that didn't touch this number — does nothing at all.
 * Pair with tabular-nums so the digits don't make the width wobble.
 */
export function CountUp({ value, text, format }: Props) {
  const ref = useRef<HTMLSpanElement>(null)
  /* What is on screen right now: a new value arriving mid-count starts from here, not from the end. */
  const shown = useRef(0)
  const formatRef = useRef(format)
  formatRef.current = format
  const textRef = useRef(text)
  textRef.current = text

  /* Layout effect: the first frame is painted before the final text React just committed flashes. */
  useLayoutEffect(() => {
    const el = ref.current
    const from = shown.current
    if (!el || from === value || !Number.isFinite(value) || reducedMotion()) {
      shown.current = value
      return
    }
    let raf = 0
    const start = performance.now()
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / DURATION)
      if (t >= 1) {
        shown.current = value
        el.textContent = textRef.current
        return
      }
      shown.current = from + (value - from) * easeOut(t)
      el.textContent = formatRef.current(shown.current)
      raf = requestAnimationFrame(tick)
    }
    tick(start)
    return () => cancelAnimationFrame(raf)
  }, [value])

  return <span ref={ref}>{text}</span>
}
