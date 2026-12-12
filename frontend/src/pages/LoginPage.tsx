import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Link as RouterLink, Navigate, useNavigate } from 'react-router-dom'
import { chakra, Link, Separator, Text, VStack } from '@chakra-ui/react'
import { useAuth } from '../context/AuthContext'
import { getErrorMessage } from '../services/authService'
import { AuthLayout } from '../components/auth/AuthLayout'
import { FormError } from '../components/auth/FormError'
import { GoogleButton } from '../components/auth/GoogleButton'
import { TextField } from '../components/auth/TextField'
import { validateEmail, validatePassword } from '../components/auth/validation'
import { GradientButton } from '../components/ui/GradientButton'

const HOME_PATH = '/dashboard'

export default function LoginPage() {
  const { user, login, loginWithTokens } = useAuth()
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [errors, setErrors] = useState<{ email?: string | null; password?: string | null }>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const oauthHandled = useRef(false)

  // Google redirect: backend sends tokens in the URL fragment (never sent to servers or logs).
  useEffect(() => {
    if (oauthHandled.current) return
    const params = new URLSearchParams(window.location.hash.replace(/^#/, ''))
    const access = params.get('access_token')
    const refresh = params.get('refresh_token')
    if (!access || !refresh) return
    oauthHandled.current = true
    window.history.replaceState(null, '', window.location.pathname)
    loginWithTokens(access, refresh)
      .then(() => navigate(HOME_PATH, { replace: true }))
      .catch((err: unknown) => setFormError(getErrorMessage(err, 'Google sign-in failed. Please try again.')))
  }, [loginWithTokens, navigate])

  if (user) return <Navigate to={HOME_PATH} replace />

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    const next = { email: validateEmail(email), password: validatePassword(password) }
    setErrors(next)
    setFormError(null)
    if (next.email || next.password) return
    setSubmitting(true)
    try {
      await login(email.trim(), password)
      navigate(HOME_PATH, { replace: true })
    } catch (err) {
      setFormError(getErrorMessage(err, 'Invalid email or password.'))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AuthLayout title="Welcome back" subtitle="Sign in to FeedbackHub">
      <chakra.form onSubmit={handleSubmit} noValidate>
        <VStack gap="4" align="stretch">
          <FormError message={formError} />
          <TextField label="Email" name="email" type="email" autoComplete="email" value={email} onChange={setEmail} error={errors.email} disabled={submitting} />
          <TextField label="Password" name="password" type="password" autoComplete="current-password" value={password} onChange={setPassword} error={errors.password} disabled={submitting} />
          <Link asChild alignSelf="end" fontSize="sm">
            <RouterLink to="/forgot-password">Forgot password?</RouterLink>
          </Link>
          <GradientButton type="submit" disabled={submitting}>
            {submitting ? 'Signing in...' : 'Sign in'}
          </GradientButton>
        </VStack>
      </chakra.form>
      <Separator />
      <GoogleButton />
      <Text fontSize="sm" textAlign="center">
        No account?{' '}
        <Link asChild fontWeight="semibold">
          <RouterLink to="/register">Create one</RouterLink>
        </Link>
      </Text>
    </AuthLayout>
  )
}
