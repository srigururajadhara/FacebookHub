import { useState, type FormEvent } from 'react'
import { Link as RouterLink } from 'react-router-dom'
import { Alert, chakra, Link, Text, VStack } from '@chakra-ui/react'
import { AuthLayout } from '../components/auth/AuthLayout'
import { TextField } from '../components/auth/TextField'
import { validateEmail } from '../components/auth/validation'
import { GradientButton } from '../components/ui/GradientButton'

// UI only: the backend has no password-reset endpoint yet.
export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [submitted, setSubmitted] = useState(false)

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    const err = validateEmail(email)
    setError(err)
    if (!err) setSubmitted(true)
  }

  return (
    <AuthLayout title="Forgot password" subtitle="Password reset is coming soon">
      {submitted ? (
        <Alert.Root status="info">
          <Alert.Indicator />
          <Alert.Title>Password reset is not available yet. Please contact support or sign in with Google.</Alert.Title>
        </Alert.Root>
      ) : (
        <chakra.form onSubmit={handleSubmit} noValidate>
          <VStack gap="4" align="stretch">
            <TextField label="Email" name="email" type="email" autoComplete="email" value={email} onChange={setEmail} error={error} />
            <GradientButton type="submit">Send reset link</GradientButton>
          </VStack>
        </chakra.form>
      )}
      <Text fontSize="sm" textAlign="center">
        <Link asChild fontWeight="semibold">
          <RouterLink to="/login">Back to sign in</RouterLink>
        </Link>
      </Text>
    </AuthLayout>
  )
}
