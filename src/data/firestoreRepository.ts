import {
  collection,
  doc,
  onSnapshot,
  writeBatch,
  type DocumentData,
  type DocumentSnapshot,
  type Firestore,
  type QuerySnapshot,
} from 'firebase/firestore'
import { emptyData } from './changes'
import type { RepoState, Repository } from './repository'
import type { AppData, Change, Goal, MonthRecord, RecurringExpense, Settings, Transaction } from '../types'

/*
  users/{uid}/transactions/{id}
  users/{uid}/months/{YYYY-MM}
  users/{uid}/recurring/{id}
  users/{uid}/goals/{id}
  users/{uid}/meta/settings
*/
const BATCH_LIMIT = 450

export const createFirestoreRepository = (db: Firestore, uid: string): Repository => {
  const root = `users/${uid}`
  const txCol = collection(db, root, 'transactions')
  const monthCol = collection(db, root, 'months')
  const recCol = collection(db, root, 'recurring')
  const goalCol = collection(db, root, 'goals')
  const settingsDoc = doc(db, root, 'meta', 'settings')

  const base = emptyData()
  let data: AppData = base
  const seen = { tx: false, months: false, rec: false, goals: false, settings: false }
  const fromCache = { tx: true, months: true, rec: true, goals: true, settings: true }
  const pending = { tx: false, months: false, rec: false, goals: false, settings: false }

  const listeners = new Set<(s: RepoState) => void>()
  const unsubs: Array<() => void> = []

  const state = (): RepoState => ({
    data,
    ready: Object.values(seen).every(Boolean),
    synced: !Object.values(fromCache).some(Boolean),
    pendingWrites: Object.values(pending).some(Boolean),
  })
  const emit = () => listeners.forEach((l) => l(state()))

  const docs = <T>(snap: QuerySnapshot<DocumentData>) => snap.docs.map((d) => d.data() as T)

  const start = () => {
    const opts = { includeMetadataChanges: true }
    unsubs.push(
      onSnapshot(txCol, opts, (snap: QuerySnapshot<DocumentData>) => {
        data = {
          ...data,
          transactions: docs<Transaction>(snap).sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
        }
        seen.tx = true
        fromCache.tx = snap.metadata.fromCache
        pending.tx = snap.metadata.hasPendingWrites
        emit()
      }),
      onSnapshot(monthCol, opts, (snap: QuerySnapshot<DocumentData>) => {
        const months: Record<string, MonthRecord> = {}
        snap.docs.forEach((d) => (months[d.id] = d.data() as MonthRecord))
        data = { ...data, months }
        seen.months = true
        fromCache.months = snap.metadata.fromCache
        pending.months = snap.metadata.hasPendingWrites
        emit()
      }),
      onSnapshot(recCol, opts, (snap: QuerySnapshot<DocumentData>) => {
        data = {
          ...data,
          recurring: docs<RecurringExpense>(snap).sort((a, b) => a.createdAt.localeCompare(b.createdAt)),
        }
        seen.rec = true
        fromCache.rec = snap.metadata.fromCache
        pending.rec = snap.metadata.hasPendingWrites
        emit()
      }),
      onSnapshot(goalCol, opts, (snap: QuerySnapshot<DocumentData>) => {
        data = {
          ...data,
          goals: docs<Goal>(snap).sort((a, b) => a.createdAt.localeCompare(b.createdAt)),
        }
        seen.goals = true
        fromCache.goals = snap.metadata.fromCache
        pending.goals = snap.metadata.hasPendingWrites
        emit()
      }),
      onSnapshot(settingsDoc, opts, (snap: DocumentSnapshot<DocumentData>) => {
        const s = snap.data() as Partial<Settings> | undefined
        data = { ...data, settings: { ...base.settings, ...s, budgets: s?.budgets ?? {} } }
        seen.settings = true
        fromCache.settings = snap.metadata.fromCache
        pending.settings = snap.metadata.hasPendingWrites
        emit()
      }),
    )
  }

  return {
    mode: 'cloud',
    subscribe(listener) {
      if (listeners.size === 0 && unsubs.length === 0) start()
      listeners.add(listener)
      listener(state())
      return () => {
        listeners.delete(listener)
        if (listeners.size === 0) {
          unsubs.splice(0).forEach((u) => u())
        }
      }
    },
    async apply(changes: Change[]) {
      /* Firestore caps a batch at 500 writes; only a big import ever gets near that. */
      for (let i = 0; i < changes.length; i += BATCH_LIMIT) {
        const batch = writeBatch(db)
        for (const c of changes.slice(i, i + BATCH_LIMIT)) {
          switch (c.op) {
            case 'putTransaction':
              batch.set(doc(txCol, c.value.id), c.value)
              break
            case 'deleteTransaction':
              batch.delete(doc(txCol, c.id))
              break
            case 'putMonth':
              batch.set(doc(monthCol, c.key), c.value)
              break
            case 'deleteMonth':
              batch.delete(doc(monthCol, c.key))
              break
            case 'putSettings':
              batch.set(settingsDoc, c.value)
              break
            case 'putRecurring':
              batch.set(doc(recCol, c.value.id), c.value)
              break
            case 'deleteRecurring':
              batch.delete(doc(recCol, c.id))
              break
            case 'putGoal':
              batch.set(doc(goalCol, c.value.id), c.value)
              break
            case 'deleteGoal':
              batch.delete(doc(goalCol, c.id))
              break
          }
        }
        /* Offline, this resolves only when the server acks — the UI already updated from cache. */
        await batch.commit()
      }
    },
  }
}
