import type { ReactElement } from 'react'
import { ChakraProvider, defaultSystem } from '@chakra-ui/react'
import { render } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { AuthProvider } from '../context/AuthContext'

interface Options {
  route?: string
  path?: string
  withAuth?: boolean
  extraRoutes?: { path: string; element: ReactElement }[]
}

/** Render under ChakraProvider + MemoryRouter (+ real AuthProvider backed by a mocked authService). */
export function renderWithProviders(ui: ReactElement, opts: Options = {}) {
  const { route = '/', path = '*', withAuth = true, extraRoutes = [] } = opts
  const routes = (
    <MemoryRouter initialEntries={[route]}>
      <Routes>
        <Route path={path} element={ui} />
        {extraRoutes.map((r) => (
          <Route key={r.path} path={r.path} element={r.element} />
        ))}
      </Routes>
    </MemoryRouter>
  )
  return render(
    <ChakraProvider value={defaultSystem}>{withAuth ? <AuthProvider>{routes}</AuthProvider> : routes}</ChakraProvider>,
  )
}
