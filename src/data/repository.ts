import type { AppData, Change } from '../types'

export interface RepoState {
  data: AppData
  /* First full read finished (cache or server). */
  ready: boolean
  /* Cloud only: the last snapshot came from the server, not just the offline cache. */
  synced: boolean
  /* Cloud only: there are writes waiting to reach the server. */
  pendingWrites: boolean
}

/* The views never know where data lives — they read RepoState and send Change lists. */
export interface Repository {
  readonly mode: 'local' | 'cloud'
  subscribe(listener: (state: RepoState) => void): () => void
  /* Atomic: all changes land or none do. Applies optimistically; rejects on server refusal. */
  apply(changes: Change[]): Promise<void>
}
