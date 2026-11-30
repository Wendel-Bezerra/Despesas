import { useEffect, useState } from 'react'
import { isFirebaseConfigured, loadCloud } from './config'
import type { CloudUser } from './firebase'
import { createLocalRepository } from './localRepository'
import type { RepoState, Repository } from './repository'

export type { CloudUser }

export type Session =
  | { status: 'loading' }
  | { status: 'signed-out' }
  | { status: 'ready'; repo: Repository; user?: CloudUser }

export function useSession(): Session {
  const [session, setSession] = useState<Session>(() =>
    isFirebaseConfigured ? { status: 'loading' } : { status: 'ready', repo: createLocalRepository() },
  )

  useEffect(() => {
    if (!isFirebaseConfigured) return
    let unsub: (() => void) | undefined
    let cancelled = false
    void loadCloud().then((cloud) => {
      if (cancelled) return
      unsub = cloud.watchSession((s) =>
        setSession(s ? { status: 'ready', repo: s.repo, user: s.user } : { status: 'signed-out' }),
      )
    })
    return () => {
      cancelled = true
      unsub?.()
    }
  }, [])

  return session
}

export function useRepoState(repo: Repository): RepoState | null {
  const [state, setState] = useState<RepoState | null>(null)
  useEffect(() => repo.subscribe(setState), [repo])
  return state
}
