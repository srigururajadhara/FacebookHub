import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { ACCESS_TOKEN_KEY, clearTokens, storeTokens } from '../services/api'
import * as authService from '../services/authService'
import type { RegisterInput } from '../services/authService'
import type { User } from '../types'

interface AuthContextType {
  user: User | null
  isLoading: boolean
  login: (email: string, password: string) => Promise<void>
  register: (input: RegisterInput) => Promise<void>
  loginWithTokens: (accessToken: string, refreshToken: string) => Promise<void>
  updateProfile: (fullName: string) => Promise<void>
  logout: () => Promise<void>
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  // Skip the restore step when there is no stored token, unless a Google redirect is pending.
  const [isLoading, setIsLoading] = useState<boolean>(() => localStorage.getItem(ACCESS_TOKEN_KEY) !== null)

  useEffect(() => {
    if (!localStorage.getItem(ACCESS_TOKEN_KEY)) return
    authService
      .getMe()
      .then(setUser)
      .catch(() => clearTokens())
      .finally(() => setIsLoading(false))
  }, [])

  const login = useCallback(async (email: string, password: string) => {
    const data = await authService.login(email, password)
    setUser(data.user)
  }, [])

  const register = useCallback(async (input: RegisterInput) => {
    const data = await authService.register(input)
    setUser(data.user)
  }, [])

  const loginWithTokens = useCallback(async (accessToken: string, refreshToken: string) => {
    storeTokens({ access_token: accessToken, refresh_token: refreshToken })
    try {
      setUser(await authService.getMe())
    } catch (error) {
      clearTokens()
      throw error
    }
  }, [])

  const updateProfile = useCallback(async (fullName: string) => {
    setUser(await authService.updateMe({ full_name: fullName }))
  }, [])

  const logout = useCallback(async () => {
    await authService.logout()
    setUser(null)
  }, [])

  const value = useMemo(
    () => ({ user, isLoading, login, register, loginWithTokens, updateProfile, logout }),
    [user, isLoading, login, register, loginWithTokens, updateProfile, logout],
  )
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth(): AuthContextType {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
