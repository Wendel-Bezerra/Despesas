/* Light module: knowing whether the cloud is set up must not pull in the Firebase SDK. */
export const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
}

/* Without a .env.local the app runs fully local, exactly like before. */
export const isFirebaseConfigured = Boolean(firebaseConfig.apiKey && firebaseConfig.projectId)

/* Firebase (~700 kB) is its own chunk, fetched only when the cloud is configured. */
export const loadCloud = () => import('./firebase')
