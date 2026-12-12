import { useState, type FormEvent } from 'react'
import { Link as RouterLink, Navigate, useNavigate } from 'react-router-dom'
import { chakra, Link, Separator, Text, VStack } from '@chakra-ui/react'
import { useAuth } from '../context/AuthContext'
import { getErrorMessage } from '../services/authService'
import { AuthLayout } from '../components/auth/AuthLayout'
import { FormError } from '../components/auth/FormError'
import { GoogleButton } from '../components/auth/GoogleButton'
import { TextField } from '../components/auth/TextField'
import { validateEmail, validateName, validatePassword } from '../components/auth/validation'
import { GradientButton } from '../components/ui/GradientButton'

const MIN_PASSWORD = 8

interface Errors {
  name?: string | null
  email?: string | null
  password?: string | null
  confirm?: string | null
}

export default function RegisterPage() {
  const { user, register } = useAuth()
  const navigate = useNavigate()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [errors, setErrors] = useState<Errors>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  if (user) return <Navigate to="/dashboard" replace />

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    const next: Errors = {
      name: validateName(name),
      email: validateEmail(email),
      password: validatePassword(password, MIN_PASSWORD),
      confirm: confirm !== password ? 'Passwords do not match' : null,
    }
    setErrors(next)
    setFormError(null)
    if (Object.values(next).some(Boolean)) return
    setSubmitting(true)
    try {
      await register({ email: email.trim(), password, full_name: name.trim() })
      navigate('/dashboard', { replace: true })
    } catch (err) {
      setFormError(getErrorMessage(err, 'Could not create your account.'))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AuthLayout title="Create your account" subtitle="Start collecting feedback in minutes">
      <chakra.form onSubmit={handleSubmit} noValidate>
        <VStack gap="4" align="stretch">
          <FormError message={formError} />
          <TextField label="Full name" name="full_name" autoComplete="name" value={name} onChange={setName} error={errors.name} disabled={submitting} />
          <TextField label="Email" name="email" type="email" autoComplete="email" value={email} onChange={setEmail} error={errors.email} disabled={submitting} />
          <TextField label="Password" name="password" type="password" autoComplete="new-password" value={password} onChange={setPassword} error={errors.password} disabled={submitting} />
          <TextField label="Confirm password" name="confirm" type="password" autoComplete="new-password" value={confirm} onChange={setConfirm} error={errors.confirm} disabled={submitting} />
          <GradientButton type="submit" disabled={submitting}>
            {submitting ? 'Creating account...' : 'Create account'}
          </GradientButton>
        </VStack>
      </chakra.form>
      <Separator />
      <GoogleButton label="Sign up with Google" />
      <Text fontSize="sm" textAlign="center">
        Already have an account?{' '}
        <Link asChild fontWeight="semibold">
          <RouterLink to="/login">Sign in</RouterLink>
        </Link>
      </Text>
    </AuthLayout>
  )
}
