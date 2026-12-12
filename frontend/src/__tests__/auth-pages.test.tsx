import { fireEvent, screen, waitFor } from '@testing-library/react'
import { AxiosError } from 'axios'
import LoginPage from '../pages/LoginPage'
import RegisterPage from '../pages/RegisterPage'
import { ProtectedRoute } from '../components/layout/ProtectedRoute'
import * as authService from '../services/authService'
import { renderWithProviders } from '../test/utils'
import type { User } from '../types'

vi.mock('../services/authService', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../services/authService')>()
  return { ...actual, login: vi.fn(), register: vi.fn(), logout: vi.fn(), getMe: vi.fn(), updateMe: vi.fn() }
})

const user = { id: 1, email: 'a@example.com', full_name: 'Ada' } as unknown as User
const dashboard = [{ path: '/dashboard', element: <div>DASHBOARD</div> }]

function fill(label: string, value: string) {
  fireEvent.change(screen.getByLabelText(new RegExp(`^${label}`)), { target: { value } })
}

function apiError(detail: unknown, status = 401) {
  return new AxiosError('x', 'ERR', undefined, undefined, {
    status,
    data: { detail },
  } as never)
}

beforeEach(() => {
  vi.clearAllMocks()
  localStorage.clear()
})

describe('LoginPage', () => {
  it('shows validation errors and does not call the service', async () => {
    renderWithProviders(<LoginPage />, { route: '/login', path: '/login', extraRoutes: dashboard })
    fireEvent.click(screen.getByRole('button', { name: 'Sign in' }))
    expect(await screen.findByText('Email is required')).toBeInTheDocument()
    expect(screen.getByText('Password is required')).toBeInTheDocument()
    expect(authService.login).not.toHaveBeenCalled()
  })

  it('rejects an invalid email', async () => {
    renderWithProviders(<LoginPage />, { route: '/login', path: '/login' })
    fill('Email', 'nope')
    fill('Password', 'secret')
    fireEvent.click(screen.getByRole('button', { name: 'Sign in' }))
    expect(await screen.findByText('Enter a valid email address')).toBeInTheDocument()
    expect(authService.login).not.toHaveBeenCalled()
  })

  it('submits trimmed credentials and navigates to the dashboard', async () => {
    vi.mocked(authService.login).mockResolvedValue({ user, access_token: 'a', refresh_token: 'r' } as never)
    renderWithProviders(<LoginPage />, { route: '/login', path: '/login', extraRoutes: dashboard })
    fill('Email', '  a@example.com ')
    fill('Password', 'secret123')
    fireEvent.click(screen.getByRole('button', { name: 'Sign in' }))
    expect(await screen.findByText('DASHBOARD')).toBeInTheDocument()
    expect(authService.login).toHaveBeenCalledWith('a@example.com', 'secret123')
  })

  it('shows the server error on failure', async () => {
    vi.mocked(authService.login).mockRejectedValue(apiError('Incorrect email or password'))
    renderWithProviders(<LoginPage />, { route: '/login', path: '/login' })
    fill('Email', 'a@example.com')
    fill('Password', 'wrongpass1')
    fireEvent.click(screen.getByRole('button', { name: 'Sign in' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Incorrect email or password')
  })
})

describe('RegisterPage', () => {
  function fillAll(over: Partial<Record<'Full name' | 'Email' | 'Password' | 'Confirm password', string>> = {}) {
    const v = { 'Full name': 'Ada', Email: 'a@example.com', Password: 'password123', 'Confirm password': 'password123', ...over }
    for (const [k, val] of Object.entries(v)) fill(k, val)
  }

  it('requires all fields', async () => {
    renderWithProviders(<RegisterPage />, { route: '/register', path: '/register' })
    fireEvent.click(screen.getByRole('button', { name: 'Create account' }))
    expect(await screen.findByText('Name is required')).toBeInTheDocument()
    expect(screen.getByText('Email is required')).toBeInTheDocument()
    expect(screen.getByText('Password is required')).toBeInTheDocument()
    expect(authService.register).not.toHaveBeenCalled()
  })

  it('enforces the 8 character minimum', async () => {
    renderWithProviders(<RegisterPage />, { route: '/register', path: '/register' })
    fillAll({ Password: 'short', 'Confirm password': 'short' })
    fireEvent.click(screen.getByRole('button', { name: 'Create account' }))
    expect(await screen.findByText('Password must be at least 8 characters')).toBeInTheDocument()
    expect(authService.register).not.toHaveBeenCalled()
  })

  it('checks that passwords match', async () => {
    renderWithProviders(<RegisterPage />, { route: '/register', path: '/register' })
    fillAll({ 'Confirm password': 'different123' })
    fireEvent.click(screen.getByRole('button', { name: 'Create account' }))
    expect(await screen.findByText('Passwords do not match')).toBeInTheDocument()
    expect(authService.register).not.toHaveBeenCalled()
  })

  it('submits and navigates on success', async () => {
    vi.mocked(authService.register).mockResolvedValue({ user, access_token: 'a', refresh_token: 'r' } as never)
    renderWithProviders(<RegisterPage />, { route: '/register', path: '/register', extraRoutes: dashboard })
    fillAll()
    fireEvent.click(screen.getByRole('button', { name: 'Create account' }))
    expect(await screen.findByText('DASHBOARD')).toBeInTheDocument()
    expect(authService.register).toHaveBeenCalledWith({
      email: 'a@example.com',
      password: 'password123',
      full_name: 'Ada',
    })
  })

  it('shows a server error (duplicate email)', async () => {
    vi.mocked(authService.register).mockRejectedValue(apiError('Email already registered', 409))
    renderWithProviders(<RegisterPage />, { route: '/register', path: '/register' })
    fillAll()
    fireEvent.click(screen.getByRole('button', { name: 'Create account' }))
    await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent('Email already registered'))
  })
})

describe('ProtectedRoute', () => {
  const protectedRoute = (
    <ProtectedRoute>
      <div>SECRET</div>
    </ProtectedRoute>
  )
  const loginRoute = [{ path: '/login', element: <div>LOGIN SCREEN</div> }]

  it('redirects anonymous users to /login', async () => {
    renderWithProviders(protectedRoute, { route: '/private', path: '/private', extraRoutes: loginRoute })
    expect(await screen.findByText('LOGIN SCREEN')).toBeInTheDocument()
    expect(screen.queryByText('SECRET')).not.toBeInTheDocument()
  })

  it('renders children once the stored session is restored', async () => {
    localStorage.setItem('access_token', 'tok')
    vi.mocked(authService.getMe).mockResolvedValue(user)
    renderWithProviders(protectedRoute, { route: '/private', path: '/private', extraRoutes: loginRoute })
    expect(await screen.findByText('SECRET')).toBeInTheDocument()
  })

  it('redirects and clears tokens when the stored session is invalid', async () => {
    localStorage.setItem('access_token', 'bad')
    vi.mocked(authService.getMe).mockRejectedValue(apiError('Invalid', 401))
    renderWithProviders(protectedRoute, { route: '/private', path: '/private', extraRoutes: loginRoute })
    expect(await screen.findByText('LOGIN SCREEN')).toBeInTheDocument()
    expect(localStorage.getItem('access_token')).toBeNull()
  })
})
