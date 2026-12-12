import { Box, Button, Container, Flex, Link, Text } from '@chakra-ui/react'
import { Link as RouterLink, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'

const LINKS = [
  { to: '/dashboard', label: 'Dashboard' },
  { to: '/forms', label: 'Forms' },
  { to: '/settings', label: 'Settings' },
] as const

export function NavBar() {
  const { user, logout } = useAuth()
  const { pathname } = useLocation()
  const navigate = useNavigate()

  const handleLogout = async () => {
    await logout()
    navigate('/login', { replace: true })
  }

  return (
    <Box as="header" borderBottomWidth="1px" bg="bg" position="sticky" top="0" zIndex="sticky">
      <Container maxW="6xl" px="4">
        <Flex h="14" align="center" justify="space-between" gap="4">
          <Flex align="center" gap="1" as="nav" aria-label="Main">
            <Link asChild fontWeight="bold" fontSize="lg" mr="4" _hover={{ textDecoration: 'none' }}>
              <RouterLink to="/dashboard">FeedbackHub</RouterLink>
            </Link>
            {LINKS.map(({ to, label }) => {
              const active = pathname === to || pathname.startsWith(`${to}/`)
              return (
                <Button
                  key={to}
                  asChild
                  size="sm"
                  variant={active ? 'subtle' : 'ghost'}
                  aria-current={active ? 'page' : undefined}
                >
                  <RouterLink to={to}>{label}</RouterLink>
                </Button>
              )
            })}
          </Flex>
          <Flex align="center" gap="3">
            <Text fontSize="sm" color="fg.muted" display={{ base: 'none', md: 'block' }}>
              {user?.full_name || user?.email}
            </Text>
            <Button size="sm" variant="outline" onClick={handleLogout}>
              Log out
            </Button>
          </Flex>
        </Flex>
      </Container>
    </Box>
  )
}
