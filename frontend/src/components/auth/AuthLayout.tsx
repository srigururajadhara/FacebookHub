import type { ReactNode } from 'react'
import { Box, Container, Heading, Text, VStack } from '@chakra-ui/react'
import { PageWrapper } from '../layout/PageWrapper'
import { GlassCard } from '../ui/GlassCard'

interface AuthLayoutProps {
  title: string
  subtitle?: string
  children: ReactNode
}

export function AuthLayout({ title, subtitle, children }: AuthLayoutProps) {
  return (
    <PageWrapper>
      <Container maxW="md" py="8" minH="100vh" display="flex" alignItems="center">
        <Box w="full">
          <GlassCard>
            <VStack gap="5" align="stretch">
              <VStack gap="1" align="start">
                <Heading size="2xl">{title}</Heading>
                {subtitle ? <Text color="fg.muted">{subtitle}</Text> : null}
              </VStack>
              {children}
            </VStack>
          </GlassCard>
        </Box>
      </Container>
    </PageWrapper>
  )
}
