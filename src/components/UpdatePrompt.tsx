import { useRegisterSW } from 'virtual:pwa-register/react'

/* Long-lived installed PWAs rarely reload, so ask the browser to look for a new build hourly. */
const CHECK_INTERVAL_MS = 60 * 60 * 1000

/**
 * Registers the service worker and, when a new build is waiting, shows a discreet banner.
 * The user decides when to reload so a half-typed form is never lost.
 */
export function UpdatePrompt() {
  const {
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW({
    onRegisteredSW(_url, registration) {
      if (!registration) return
      setInterval(() => {
        if (navigator.onLine) registration.update().catch(() => {})
      }, CHECK_INTERVAL_MS)
    },
  })

  if (!needRefresh) return null

  return (
    /* Top of the screen: the bottom belongs to the tab bar and the toasts. */
    <div
      role="status"
      aria-live="polite"
      className="fixed inset-x-0 top-[calc(12px+env(safe-area-inset-top))] z-50 flex justify-center px-4 pointer-events-none"
    >
      <div className="card animate-fade-up pointer-events-auto flex items-center gap-2 max-w-full pl-3.5 pr-1.5 py-1.5 shadow-lg">
        <span className="text-[13px] text-ink min-w-0">Nova versão disponível</span>
        <button
          type="button"
          onClick={() => updateServiceWorker(true)}
          className="press shrink-0 bg-night hover:bg-night-hover text-white rounded-[9px] px-3 py-2 text-[13px] font-semibold"
        >
          Atualizar
        </button>
        <button
          type="button"
          aria-label="Dispensar aviso de atualização"
          onClick={() => setNeedRefresh(false)}
          className="press shrink-0 rounded-[9px] px-2.5 py-2 text-[13px] text-ink-muted hover:bg-subtle"
        >
          Depois
        </button>
      </div>
    </div>
  )
}
