import { useRef, useState } from 'react'

interface Props {
  onConfirm: () => void
  children: React.ReactNode
  holdingLabel?: React.ReactNode
  className?: string
  title?: string
  durationMs?: number
}

/* For rare, hard-to-undo actions: you hold to confirm instead of clicking through a dialog.
   Filling is slow and linear (you're deciding); letting go snaps back fast (the system is responding). */
export function HoldButton({
  onConfirm,
  children,
  holdingLabel = 'Segure…',
  className = '',
  title,
  durationMs = 1200,
}: Props) {
  const [holding, setHolding] = useState(false)
  const timer = useRef<number>()

  const start = () => {
    if (holding) return
    setHolding(true)
    timer.current = window.setTimeout(() => {
      setHolding(false)
      onConfirm()
    }, durationMs)
  }
  const cancel = () => {
    window.clearTimeout(timer.current)
    setHolding(false)
  }

  return (
    <button
      type="button"
      title={title}
      data-holding={holding}
      style={{ '--hold-ms': `${durationMs}ms` } as React.CSSProperties}
      onPointerDown={(e) => {
        if (e.button !== 0) return
        e.currentTarget.setPointerCapture(e.pointerId)
        start()
      }}
      onPointerUp={cancel}
      onPointerCancel={cancel}
      onKeyDown={(e) => {
        if ((e.key === 'Enter' || e.key === ' ') && !e.repeat) {
          e.preventDefault()
          start()
        }
      }}
      onKeyUp={(e) => (e.key === 'Enter' || e.key === ' ') && cancel()}
      onBlur={cancel}
      onContextMenu={(e) => e.preventDefault()}
      className={`hold press relative overflow-hidden select-none touch-none ${className}`}
    >
      <span aria-hidden className="hold-fill" />
      <span className="relative">{holding ? holdingLabel : children}</span>
    </button>
  )
}
