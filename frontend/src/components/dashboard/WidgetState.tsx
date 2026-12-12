import type { ReactNode } from 'react'
import { Button, Skeleton, Text, VStack } from '@chakra-ui/react'

interface WidgetStateProps {
  loading: boolean
  error: string | null
  empty: boolean
  emptyMessage: string
  onRetry: () => void
  skeletonHeight?: string
  children: ReactNode
}

export function WidgetState({
  loading,
  error,
  empty,
  emptyMessage,
  onRetry,
  skeletonHeight = '48',
  children,
}: WidgetStateProps) {
  if (loading) return <Skeleton h={skeletonHeight} rounded="lg" aria-label="Loading" />
  if (error) {
    return (
      <VStack role="alert" py="6" gap="3">
        <Text color="red.600">{error}</Text>
        <Button size="sm" variant="outline" onClick={onRetry}>
          Retry
        </Button>
      </VStack>
    )
  }
  if (empty) {
    return (
      <Text py="10" textAlign="center" color="gray.600">
        {emptyMessage}
      </Text>
    )
  }
  return <>{children}</>
}
