import { useState } from 'react'
import { Link as RouterLink, useNavigate } from 'react-router-dom'
import { Container, Heading, HStack, Link, Text, VStack } from '@chakra-ui/react'
import { useAuth } from '../context/AuthContext'
import { PageWrapper } from '../components/layout/PageWrapper'
import { GlassCard } from '../components/ui/GlassCard'
import { GradientButton } from '../components/ui/GradientButton'

export default function SettingsPage() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const [loggingOut, setLoggingOut] = useState(false)

  const handleLogout = async () => {
    setLoggingOut(true)
    await logout()
    navigate('/login', { replace: true })
  }

  return (
    <PageWrapper>
      <Container maxW="lg" py="10">
        <GlassCard>
          <Heading mb="4">Settings</Heading>
          <VStack gap="4" align="stretch">
            <HStack justify="space-between">
              <Text color="fg.muted">Name</Text>
              <Text fontWeight="medium">{user?.full_name ?? 'Not set'}</Text>
            </HStack>
            <HStack justify="space-between">
              <Text color="fg.muted">Email</Text>
              <Text fontWeight="medium">{user?.email}</Text>
            </HStack>
            <Link asChild fontWeight="semibold">
              <RouterLink to="/profile">Edit profile</RouterLink>
            </Link>
            <GradientButton type="button" onClick={handleLogout} disabled={loggingOut}>
              {loggingOut ? 'Logging out...' : 'Log out'}
            </GradientButton>
          </VStack>
        </GlassCard>
      </Container>
    </PageWrapper>
  )
}
