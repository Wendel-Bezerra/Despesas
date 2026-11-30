import { initializeApp, type FirebaseApp } from 'firebase/app'
import {
  GoogleAuthProvider,
  getAuth,
  onAuthStateChanged,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  type Auth,
} from 'firebase/auth'
import {
  initializeFirestore,
  persistentLocalCache,
  persistentMultipleTabManager,
  type Firestore,
} from 'firebase/firestore'
import { firebaseConfig as config, isFirebaseConfigured } from './config'
import { createFirestoreRepository } from './firestoreRepository'
import type { Repository } from './repository'


let app: FirebaseApp | undefined
let auth: Auth | undefined
let db: Firestore | undefined

export const firebase = () => {
  if (!isFirebaseConfigured) throw new Error('Firebase não configurado (.env.local)')
  if (!app) {
    app = initializeApp(config)
    auth = getAuth(app)
    /* IndexedDB cache: works offline, syncs when back online, shared across tabs. */
    db = initializeFirestore(app, {
      localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }),
      ignoreUndefinedProperties: true,
    })
  }
  return { app: app!, auth: auth!, db: db! }
}

export const signInWithGoogle = async () => {
  const { auth } = firebase()
  const provider = new GoogleAuthProvider()
  provider.setCustomParameters({ prompt: 'select_account' })
  try {
    await signInWithPopup(auth, provider)
  } catch (err) {
    /* Some mobile browsers block popups — the redirect flow always works. */
    const code = (err as { code?: string }).code
    if (code === 'auth/popup-blocked' || code === 'auth/operation-not-supported-in-this-environment') {
      await signInWithRedirect(auth, provider)
      return
    }
    throw err
  }
}

export const signOutCloud = () => signOut(firebase().auth)

export interface CloudUser {
  name: string
  email: string
}

/* Calls back with a repository bound to the signed-in user, or null when signed out. */
export const watchSession = (cb: (s: { repo: Repository; user: CloudUser } | null) => void) => {
  const { auth, db } = firebase()
  return onAuthStateChanged(auth, (u) =>
    cb(
      u
        ? {
            repo: createFirestoreRepository(db, u.uid),
            user: { name: u.displayName ?? '', email: u.email ?? '' },
          }
        : null,
    ),
  )
}
