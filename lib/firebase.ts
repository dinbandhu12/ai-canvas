import { initializeApp, getApps, FirebaseApp } from 'firebase/app'
import { getAuth, GoogleAuthProvider, signInWithPopup, signOut, Auth } from 'firebase/auth'

const apiKey = process.env.NEXT_PUBLIC_FIREBASE_API_KEY

// Only initialize Firebase if the API key is actually present and non-empty
const isConfigured =
  typeof window !== 'undefined' &&
  typeof apiKey === 'string' &&
  apiKey.length > 0

let app: FirebaseApp | undefined
let auth: Auth | undefined

if (isConfigured) {
  try {
    app = getApps().length === 0
      ? initializeApp({
          apiKey,
          authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
          projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
        })
      : getApps()[0]
    auth = getAuth(app)
  } catch {
    // Firebase init failed (e.g. invalid config) — treat as not configured
    auth = undefined
  }
}

export { auth }
export { isConfigured as isFirebaseConfigured }

export const googleProvider = new GoogleAuthProvider()

export async function signInWithGoogle() {
  if (!auth) throw new Error('Firebase is not configured')
  return signInWithPopup(auth, googleProvider)
}

export async function signOutUser() {
  if (!auth) throw new Error('Firebase is not configured')
  return signOut(auth)
}
