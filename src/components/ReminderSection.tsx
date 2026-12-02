import { useEffect, useState } from 'react'
import {
  reminderPermission,
  remindersEnabled,
  requestReminderPermission,
  setRemindersEnabled,
  showSystemNotification,
  type ReminderPermission,
} from '../data/useBillReminders'
import { buildReminder } from '../utils/reminders'
import type { AppData } from '../types'
import { toast } from './Toast'

const STATE_TEXT: Record<Exclude<ReminderPermission, 'granted' | 'default'>, string> = {
  denied:
    'As notificações do Saldo estão bloqueadas neste navegador. Libere nas configurações do site (o cadeado ao lado do endereço) ou nas notificações do aparelho e ative de novo.',
  unsupported:
    'Este navegador não mostra notificações. No iPhone, adicione o Saldo à Tela de Início e abra por lá para poder ativar.',
}

export function ReminderSection({ data }: { data: AppData }) {
  const [enabled, setEnabled] = useState(remindersEnabled)
  const [permission, setPermission] = useState<ReminderPermission>(reminderPermission)
  const [asking, setAsking] = useState(false)

  /* The permission can be changed in the browser settings while the app is in the background. */
  useEffect(() => {
    const sync = () => setPermission(reminderPermission())
    document.addEventListener('visibilitychange', sync)
    return () => document.removeEventListener('visibilitychange', sync)
  }, [])

  const blocked = permission === 'denied' || permission === 'unsupported'
  /* The stored wish survives a revoked permission, but the switch only shows what really works. */
  const on = enabled && permission === 'granted'

  const toggle = async () => {
    if (on) {
      setRemindersEnabled(false)
      setEnabled(false)
      return
    }
    setAsking(true)
    const result = permission === 'granted' ? permission : await requestReminderPermission()
    setAsking(false)
    setPermission(result)
    if (result !== 'granted') {
      if (result === 'default') toast('Sem a permissão não dá para avisar', { tone: 'error' })
      return
    }
    setRemindersEnabled(true)
    setEnabled(true)
  }

  const test = async () => {
    const reminder = buildReminder(data)
    const shown = await showSystemNotification(
      reminder?.title ?? 'Aviso de teste do Saldo',
      reminder?.body ?? 'É assim que o lembrete aparece. Hoje não há contas vencendo.',
    )
    if (shown) toast('Aviso enviado')
    else toast('O navegador não mostrou o aviso', { tone: 'error' })
  }

  return (
    <section className="card p-5 sm:p-[26px]">
      <h3 className="font-display text-[17px] font-semibold">Lembretes</h3>
      <p className="text-[13.5px] text-ink-muted mt-1.5 mb-4">
        Um aviso por dia quando há conta atrasada, vencendo hoje ou amanhã. Ele aparece quando você
        abre o Saldo — não há servidor enviando avisos com o app fechado. Vale só para este aparelho.
      </p>

      <div className="flex items-center justify-between gap-4">
        <span id="reminder-toggle-label" className="text-sm min-w-0">
          Avisar sobre contas a vencer
        </span>
        <button
          type="button"
          role="switch"
          aria-checked={on}
          aria-labelledby="reminder-toggle-label"
          disabled={blocked || asking}
          onClick={() => void toggle()}
          className={`press relative flex-none w-[46px] h-7 rounded-full transition-colors duration-200
                      disabled:opacity-40 disabled:cursor-not-allowed ${on ? 'bg-money-in' : 'bg-track'}`}
        >
          <span
            aria-hidden
            className="absolute top-[3px] left-[3px] w-[22px] h-[22px] rounded-full bg-white shadow-sm
                       transition-transform duration-200 ease-out motion-reduce:transition-none"
            style={{ transform: on ? 'translateX(18px)' : 'none' }}
          />
        </button>
      </div>

      {blocked && (
        <p role="status" className="text-[12.5px] text-ink-muted mt-3 px-3.5 py-3 bg-subtle rounded-xl">
          {STATE_TEXT[permission]}
        </p>
      )}

      {on && (
        <div className="mt-4 flex items-center justify-between gap-3 animate-fade-up">
          <span className="text-[12.5px] text-ink-faint">Confira como o aviso chega neste aparelho.</span>
          <button
            type="button"
            onClick={() => void test()}
            className="press flex-none border border-line-strong rounded-[9px] px-3 py-[7px] text-[12.5px]
                       font-medium text-ink-muted bg-surface hover:text-ink hover:border-line-hover"
          >
            Testar aviso
          </button>
        </div>
      )}
    </section>
  )
}
