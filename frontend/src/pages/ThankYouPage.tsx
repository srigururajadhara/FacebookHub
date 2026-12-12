import { Container, Heading, Text } from '@chakra-ui/react'
import { PageWrapper } from '../components/layout/PageWrapper'
import { GlassCard } from '../components/ui/GlassCard'

export default function ThankYouPage() {
  return (
    <PageWrapper>
      <Container maxW="lg" py={{ base: '10', md: '20' }} px="4">
        <GlassCard textAlign="center">
          <Heading size="2xl">Thank you!</Heading>
          <Text mt="3">Your feedback has been submitted. We appreciate you taking the time.</Text>
        </GlassCard>
      </Container>
    </PageWrapper>
  )
}
