import { Skeleton, Text } from '@chakra-ui/react'
import { GlassCard } from '../ui/GlassCard'

interface StatCardProps {
  label: string
  value: string
  loading: boolean
  error: string | null
  hint?: string
}

export function StatCard({ label, value, loading, error, hint }: StatCardProps) {
  return (
    <GlassCard>
      <Text fontSize="sm" color="gray.700" fontWeight="medium">
        {label}
      </Text>
      {loading ? (
        <Skeleton h="10" mt="2" w="24" aria-label="Loading" />
      ) : error ? (
        <Text mt="2" color="red.600" role="alert">
          Unavailable
        </Text>
      ) : (
        <>
          <Text fontSize="4xl" fontWeight="bold" lineHeight="1.2">
            {value}
          </Text>
          {hint && (
            <Text fontSize="sm" color="gray.600">
              {hint}
            </Text>
          )}
        </>
      )}
    </GlassCard>
  )
}
