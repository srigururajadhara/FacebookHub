import { Container, Heading, Text } from '@chakra-ui/react'
import { PageWrapper } from '../layout/PageWrapper'
import { GlassCard } from './GlassCard'

export function PlaceholderPage({ title }: { title: string }) {
  return (
    <PageWrapper>
      <Container py="10">
        <GlassCard>
          <Heading>{title}</Heading>
          <Text mt="2">Coming soon.</Text>
        </GlassCard>
      </Container>
    </PageWrapper>
  )
}
