import { createAuthClient } from 'better-auth/react'
import { usernameClient } from 'better-auth/client/plugins'

const getBaseUrl = () => {
  const authUrl = import.meta.env.VITE_AUTH_URL?.trim()
  if (authUrl && /^https?:\/\//i.test(authUrl)) {
    return authUrl.replace(/\/+$/, '')
  }

  const envUrl = import.meta.env.VITE_API_URL?.trim()
  if (envUrl && /^https?:\/\//i.test(envUrl)) {
    return envUrl
      .replace(/\/+$/, '')
      .replace(/\/api(?:\/notes)?$/i, '')
  }

  if (typeof window !== 'undefined' && !import.meta.env.DEV) {
    return window.location.origin
  }

  return 'http://localhost:5000'
}

export const authClient = createAuthClient({
  baseURL: getBaseUrl(),
  plugins: [
    usernameClient(),
  ],
})

export const {
  signIn,
  signUp,
  signOut,
  useSession,
} = authClient

export default authClient
