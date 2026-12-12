import type { AxiosRequestConfig } from 'axios'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import api from '../services/api'
import { getMe, logout, updateMe } from '../services/authService'

// Regression: auth routes live at /auth/*, NOT /api/v1/auth/*. A relative API origin once made
// the shared client add the /api/v1 prefix, so every page reload failed to restore the session.
describe('authService request URLs', () => {
  const origin: string = import.meta.env.VITE_API_URL ?? ''
  const requested: string[] = []
  const original = api.defaults.adapter

  beforeEach(() => {
    requested.length = 0
    api.defaults.adapter = async (config: AxiosRequestConfig) => {
      requested.push(api.getUri(config))
      return { data: {}, status: 200, statusText: 'OK', headers: {}, config } as never
    }
  })
  afterEach(() => {
    api.defaults.adapter = original
  })

  it('calls /auth/me, PUT /auth/me and /auth/logout without the /api/v1 prefix', async () => {
    await getMe()
    await updateMe({ full_name: 'A' })
    await logout()
    expect(requested).toEqual([`${origin}/auth/me`, `${origin}/auth/me`, `${origin}/auth/logout`])
  })

  it('still prefixes ordinary API calls with /api/v1', async () => {
    await api.get('/forms')
    expect(requested).toEqual([`${origin}/api/v1/forms`])
  })
})
