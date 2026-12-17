import { createAuthClient } from 'better-auth/react'
import { usernameClient } from 'better-auth/client/plugins'

const AUTH_TOKEN_KEY = 'sanctuary_auth_token'

export const getStoredAuthToken = () => {
  if (typeof window === 'undefined') return null
  return localStorage.getItem(AUTH_TOKEN_KEY)
}

export const setStoredAuthToken = (token) => {
  if (typeof window === 'undefined' || !token) return
  localStorage.setItem(AUTH_TOKEN_KEY, token)
}

export const clearStoredAuthToken = () => {
  if (typeof window === 'undefined') return
  localStorage.removeItem(AUTH_TOKEN_KEY)
}

const consumeOAuthTokenFromHash = () => {
  if (typeof window === 'undefined' || !window.location.hash) return
  const params = new URLSearchParams(window.location.hash.slice(1))
  const token = params.get('token')
  if (!token) return

  setStoredAuthToken(token)
  params.delete('token')
  const remaining = params.toString()
  const cleanUrl = `${window.location.pathname}${window.location.search}${remaining ? `#${remaining}` : ''}`
  window.history.replaceState(null, '', cleanUrl)
}

export const getAuthBaseUrl = () => {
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

consumeOAuthTokenFromHash()

export const authClient = createAuthClient({
  baseURL: getAuthBaseUrl(),
  plugins: [
    usernameClient(),
  ],
  fetchOptions: {
    auth: {
      type: 'Bearer',
      token: () => getStoredAuthToken() || undefined,
    },
    onSuccess: (ctx) => {
      const token = ctx.response.headers.get('set-auth-token')
      if (token) {
        setStoredAuthToken(token)
      }
    },
  },
})

export const {
  signIn,
  signUp,
  signOut,
  useSession,
} = authClient

export default authClient
