import { useEffect, useRef } from 'react'
import { todayISO } from '../utils/finance'
import { buildReminder } from '../utils/reminders'
import type { AppData } from '../types'

/* Per-device preference, like the theme: notification permission belongs to the browser, not the account. */
const ENABLED_KEY = 'saldo:reminders'
/* 'YYYY-MM-DD' of the last day a reminder was shown */
const LAST_KEY = 'saldo:reminders:last'
/* Same tag every time, so a new reminder replaces the old one instead of piling up */
const TAG = 'saldo-contas'

/* Storage can throw (private mode, blocked site data); reminders must never break the app. */
const read = (key: string): string | null => {
  try {
    return window.localStorage.getItem(key)
  } catch {
    return null
  }
}

const write = (key: string, value: string | null) => {
  try {
    if (value === null) window.localStorage.removeItem(key)
    else window.localStorage.setItem(key, value)
  } catch {
    /* ignore */
  }
}

export const remindersEnabled = (): boolean => read(ENABLED_KEY) === '1'

export const setRemindersEnabled = (on: boolean) => write(ENABLED_KEY, on ? '1' : null)

export type ReminderPermission = NotificationPermission | 'unsupported'

/* iOS Safari outside an installed PWA has no Notification at all. */
export const reminderPermission = (): ReminderPermission => {
  try {
    return typeof Notification === 'undefined' ? 'unsupported' : Notification.permission
  } catch {
    return 'unsupported'
  }
}

export const requestReminderPermission = async (): Promise<ReminderPermission> => {
  if (reminderPermission() === 'unsupported') return 'unsupported'
  try {
    /* Old Safari only takes a callback and returns undefined, so read the result back afterwards. */
    const result = await new Promise<NotificationPermission | undefined>((resolve, reject) => {
      const p = Notification.requestPermission(resolve) as Promise<NotificationPermission> | undefined
      if (p && typeof p.then === 'function') p.then(resolve, reject)
    })
    return result ?? reminderPermission()
  } catch {
    return reminderPermission()
  }
}

/* Shows a system notification; resolves false when the browser would not show it. Never throws. */
export const showSystemNotification = async (title: string, body: string): Promise<boolean> => {
  if (reminderPermission() !== 'granted') return false
  const options: NotificationOptions = { body, tag: TAG, lang: 'pt-BR' }
  try {
    /* `ready` never resolves without a registered worker, so check for one first. */
    const registered = 'serviceWorker' in navigator && (await navigator.serviceWorker.getRegistration())
    if (registered) {
      const reg = await navigator.serviceWorker.ready
      await reg.showNotification(title, options)
      return true
    }
  } catch {
    /* fall through to the page-level API */
  }
  try {
    /* Android Chrome throws here (it only allows notifications through a service worker). */
    new Notification(title, options)
    return true
  } catch {
    return false
  }
}

/* One system notification per day, when the app is opened or comes back to the foreground and a
   bill of the open month is late, due today or due tomorrow. There is no server: nothing is sent
   while the app is closed. */
export function useBillReminders(data: AppData | null | undefined) {
  const dataRef = useRef(data)
  dataRef.current = data
  const busy = useRef(false)

  useEffect(() => {
    const check = async () => {
      const current = dataRef.current
      if (!current || busy.current) return
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return
      if (!remindersEnabled() || reminderPermission() !== 'granted') return
      const today = todayISO()
      if (read(LAST_KEY) === today) return
      const reminder = buildReminder(current, today)
      if (!reminder) return
      busy.current = true
      try {
        /* Remember the day only when it was really shown, so a failure retries on the next open. */
        if (await showSystemNotification(reminder.title, reminder.body)) write(LAST_KEY, today)
      } finally {
        busy.current = false
      }
    }

    void check()
    const onVisible = () => {
      if (document.visibilityState === 'visible') void check()
    }
    document.addEventListener('visibilitychange', onVisible)
    return () => document.removeEventListener('visibilitychange', onVisible)
    /* Re-run when the data changes: on a cold start the bills arrive after the first render. */
  }, [data])
}
