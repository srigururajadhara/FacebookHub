import { render, screen } from '@testing-library/react'
import App from './App'

describe('App', () => {
  it('renders the login page at /login', async () => {
    window.history.pushState({}, '', '/login')
    render(<App />)
    expect(await screen.findByText('Welcome back')).toBeInTheDocument()
  })
})
