import axios, { AxiosError, type InternalAxiosRequestConfig } from 'axios'
import type { TokenPair } from '../types'

const API_PREFIX = '/api/v1'
// Empty by default: the API is served from the same origin (nginx proxies /api and /auth).
export const API_ORIGIN: string = import.meta.env.VITE_API_URL ?? ''
const baseURL = `${API_ORIGIN}${API_PREFIX}`

export const ACCESS_TOKEN_KEY = 'access_token'
export const REFRESH_TOKEN_KEY = 'refresh_token'

interface RetryableConfig extends InternalAxiosRequestConfig {
  _retry?: boolean
}

const api = axios.create({ baseURL })

export function storeTokens(tokens: Pick<TokenPair, 'access_token' | 'refresh_token'>): void {
  localStorage.setItem(ACCESS_TOKEN_KEY, tokens.access_token)
  localStorage.setItem(REFRESH_TOKEN_KEY, tokens.refresh_token)
}

export function clearTokens(): void {
  localStorage.removeItem(ACCESS_TOKEN_KEY)
  localStorage.removeItem(REFRESH_TOKEN_KEY)
}

api.interceptors.request.use((config) => {
  const token = localStorage.getItem(ACCESS_TOKEN_KEY)
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

let refreshPromise: Promise<TokenPair> | null = null

function refreshTokens(): Promise<TokenPair> {
  const refresh = localStorage.getItem(REFRESH_TOKEN_KEY)
  if (!refresh) {
    return Promise.reject(new Error('No refresh token'))
  }
  refreshPromise ??= axios
    .post<TokenPair>(`${API_ORIGIN}/auth/refresh`, { refresh_token: refresh })
    .then((res) => {
      storeTokens(res.data)
      return res.data
    })
    .finally(() => {
      refreshPromise = null
    })
  return refreshPromise
}

api.interceptors.response.use(
  (res) => res,
  async (error: AxiosError) => {
    const original = error.config as RetryableConfig | undefined
    if (error.response?.status === 401 && original && !original._retry) {
      original._retry = true
      try {
        const tokens = await refreshTokens()
        original.headers.Authorization = `Bearer ${tokens.access_token}`
        return await api(original)
      } catch {
        clearTokens()
        return Promise.reject(error)
      }
    }
    return Promise.reject(error)
  },
)

export default api
