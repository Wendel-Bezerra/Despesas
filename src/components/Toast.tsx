import { useEffect, useRef, useState } from 'react'

export interface ToastOptions {
  action?: { label: string; onClick: () => void }
  tone?: 'neutral' | 'error'
  duration?: number
}

interface ToastItem extends ToastOptions {
  id: number
  message: string
}

/* Module-level store: call toast() from anywhere, render <Toaster /> once. */
let items: ToastItem[] = []
let nextId = 1
const listeners = new Set<(items: ToastItem[]) => void>()
const emit = () => listeners.forEach((l) => l(items))

export const toast = (message: string, opts: ToastOptions = {}) => {
  /* One at a time: a new action replaces the old toast instead of stacking up. */
  items = [{ id: nextId++, message, ...opts }]
  emit()
}

const dismiss = (id: number) => {
  items = items.filter((t) => t.id !== id)
  emit()
}

function ToastView({ item }: { item: ToastItem }) {
  const [shown, setShown] = useState(false)
  const remaining = useRef(item.duration ?? (item.action ? 6000 : 3500))
  const startedAt = useRef(0)
  const timer = useRef<number>()
  const [paused, setPaused] = useState(false)

  useEffect(() => {
    const raf = requestAnimationFrame(() => setShown(true))
    return () => cancelAnimationFrame(raf)
  }, [])

  /* Pause while hovered or while the tab is hidden — nobody reads a toast in a background tab. */
  useEffect(() => {
    const onVisibility = () => setPaused(document.hidden)
    document.addEventListener('visibilitychange', onVisibility)
    return () => document.removeEventListener('visibilitychange', onVisibility)
  }, [])

  useEffect(() => {
    if (paused) return
    startedAt.current = Date.now()
    timer.current = window.setTimeout(() => dismiss(item.id), remaining.current)
    return () => {
      window.clearTimeout(timer.current)
      remaining.current -= Date.now() - startedAt.current
    }
  }, [paused, item.id])

  return (
    <div
      role="status"
      onPointerEnter={() => setPaused(true)}
      onPointerLeave={() => setPaused(document.hidden)}
      data-shown={shown}
      className="toast pointer-events-auto flex items-center gap-3 rounded-[13px] bg-night text-white
                 pl-4 pr-2 py-2 shadow-[0_8px_30px_rgba(18,22,28,0.18)] text-[13.5px] max-w-[calc(100vw-32px)]"
    >
      <span className={item.tone === 'error' ? 'text-[#ff8a80]' : ''}>{item.message}</span>
      {item.action ? (
        <button
          type="button"
          onClick={() => {
            item.action!.onClick()
            dismiss(item.id)
          }}
          className="press rounded-[9px] px-3 py-1.5 font-semibold text-[#7ea6f5] hover:bg-night-soft"
        >
          {item.action.label}
        </button>
      ) : (
        <span className="w-2" />
      )}
    </div>
  )
}

export function Toaster() {
  const [list, setList] = useState(items)
  useEffect(() => {
    listeners.add(setList)
    return () => {
      listeners.delete(setList)
    }
  }, [])

  return (
    /* Sits above the mobile tab bar; on desktop it's bottom-center of the viewport. */
    <div
      aria-live="polite"
      className="fixed inset-x-0 bottom-[calc(84px+env(safe-area-inset-bottom))] lg:bottom-6 z-50
                 flex justify-center pointer-events-none px-4"
    >
      {list.map((t) => (
        <ToastView key={t.id} item={t} />
      ))}
    </div>
  )
}
