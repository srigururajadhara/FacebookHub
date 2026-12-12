import type { ReactNode } from 'react'
import { Navigate } from 'react-router-dom'
import { Spinner, Center } from '@chakra-ui/react'
import { useAuth } from '../../context/AuthContext'
import { NavBar } from './NavBar'

export function ProtectedRoute({ children }: { children: ReactNode }) {
  const { user, isLoading } = useAuth()
  if (isLoading) {
    return (
      <Center minH="100vh">
        <Spinner />
      </Center>
    )
  }
  if (!user) return <Navigate to="/login" replace />
  return (
    <>
      <NavBar />
      {children}
    </>
  )
}
