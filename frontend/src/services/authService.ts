import axios, { isAxiosError } from 'axios'
import api, { clearTokens, storeTokens, REFRESH_TOKEN_KEY } from './api'
import type { TokenPair, User } from '../types'

// Auth routes live at the API root, NOT under /api/v1.
const API_ROOT: string = import.meta.env.VITE_API_URL ?? ''
// The shared `api` client prefixes /api/v1; auth routes must bypass that prefix.
const AT_ROOT = { baseURL: API_ROOT }

export interface AuthResponse extends TokenPair {
  user: User
}

export interface RegisterInput {
  email: string
  password: string
  full_name: string
}

export interface ProfileUpdate {
  full_name: string
}

export function getErrorMessage(error: unknown, fallback = 'Something went wrong. Please try again.'): string {
  if (isAxiosError<{ detail?: unknown }>(error)) {
    const detail = error.response?.data?.detail
    if (typeof detail === 'string') return detail
    if (Array.isArray(detail) && detail.length > 0) {
      const first: unknown = detail[0]
      if (typeof first === 'object' && first !== null && 'msg' in first && typeof first.msg === 'string') {
        return first.msg
      }
    }
    if (!error.response) return 'Cannot reach the server. Check your connection.'
  }
  return fallback
}

export async function login(email: string, password: string): Promise<AuthResponse> {
  const { data } = await axios.post<AuthResponse>(`${API_ROOT}/auth/login`, { email, password })
  storeTokens(data)
  return data
}

export async function register(input: RegisterInput): Promise<AuthResponse> {
  const { data } = await axios.post<AuthResponse>(`${API_ROOT}/auth/register`, input)
  storeTokens(data)
  return data
}

export async function logout(): Promise<void> {
  try {
    await api.post('/auth/logout', { refresh_token: localStorage.getItem(REFRESH_TOKEN_KEY) }, AT_ROOT)
  } catch {
    // Best effort: local session is cleared regardless.
  } finally {
    clearTokens()
  }
}

export async function getMe(): Promise<User> {
  const { data } = await api.get<User>('/auth/me', AT_ROOT)
  return data
}

export async function updateMe(update: ProfileUpdate): Promise<User> {
  const { data } = await api.put<User>('/auth/me', update, AT_ROOT)
  return data
}

export function getGoogleLoginUrl(): string {
  return `${API_ROOT}/auth/google`
}
