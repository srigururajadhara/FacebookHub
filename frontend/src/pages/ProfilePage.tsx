import { useState, type FormEvent } from 'react'
import { chakra, Container, Heading, Text, VStack } from '@chakra-ui/react'
import { useAuth } from '../context/AuthContext'
import { getErrorMessage } from '../services/authService'
import { FormError } from '../components/auth/FormError'
import { TextField } from '../components/auth/TextField'
import { validateName } from '../components/auth/validation'
import { PageWrapper } from '../components/layout/PageWrapper'
import { GlassCard } from '../components/ui/GlassCard'
import { GradientButton } from '../components/ui/GradientButton'

export default function ProfilePage() {
  const { user, updateProfile } = useAuth()
  const [name, setName] = useState(user?.full_name ?? '')
  const [error, setError] = useState<string | null>(null)
  const [formError, setFormError] = useState<string | null>(null)
  const [saved, setSaved] = useState(false)
  const [saving, setSaving] = useState(false)

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    const err = validateName(name)
    setError(err)
    setFormError(null)
    setSaved(false)
    if (err) return
    setSaving(true)
    try {
      await updateProfile(name.trim())
      setSaved(true)
    } catch (e2) {
      setFormError(getErrorMessage(e2, 'Could not update your profile.'))
    } finally {
      setSaving(false)
    }
  }

  return (
    <PageWrapper>
      <Container maxW="lg" py="10">
        <GlassCard>
          <Heading mb="4">Profile</Heading>
          <chakra.form onSubmit={handleSubmit} noValidate>
            <VStack gap="4" align="stretch">
              <FormError message={formError} />
              <TextField label="Email" name="email" value={user?.email ?? ''} onChange={() => undefined} disabled />
              <TextField label="Full name" name="full_name" autoComplete="name" value={name} onChange={setName} error={error} disabled={saving} />
              {saved ? <Text color="green.500" role="status">Profile updated.</Text> : null}
              <GradientButton type="submit" disabled={saving}>
                {saving ? 'Saving...' : 'Save changes'}
              </GradientButton>
            </VStack>
          </chakra.form>
        </GlassCard>
      </Container>
    </PageWrapper>
  )
}
