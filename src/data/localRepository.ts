import { applyChanges, emptyData } from './changes'
import { STORE_KEY, loadLocal } from './migrate'
import type { RepoState, Repository } from './repository'
import type { AppData, Change } from '../types'

const read = (key: string) => window.localStorage.getItem(key)

export const readLocalData = (): AppData | null => loadLocal(read)

export const createLocalRepository = (): Repository => {
  let data = readLocalData() ?? emptyData()
  const listeners = new Set<(s: RepoState) => void>()
  const state = (): RepoState => ({ data, ready: true, synced: true, pendingWrites: false })

  const persist = () => {
    try {
      window.localStorage.setItem(STORE_KEY, JSON.stringify(data))
    } catch {
      /* quota — the in-memory state still works for this session */
    }
  }

  /* Another tab wrote — keep this one in step. */
  window.addEventListener('storage', (e) => {
    if (e.key !== STORE_KEY) return
    data = readLocalData() ?? emptyData()
    listeners.forEach((l) => l(state()))
  })

  return {
    mode: 'local',
    subscribe(listener) {
      listeners.add(listener)
      listener(state())
      return () => listeners.delete(listener)
    },
    async apply(changes: Change[]) {
      data = applyChanges(data, changes)
      persist()
      listeners.forEach((l) => l(state()))
    },
  }
}
