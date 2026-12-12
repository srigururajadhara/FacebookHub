import { Badge } from '@chakra-ui/react'

interface SentimentBadgeProps {
  label: 'positive' | 'neutral' | 'negative' | null | undefined
}

const PALETTE = {
  positive: 'green',
  neutral: 'gray',
  negative: 'red',
} as const

export function SentimentBadge({ label }: SentimentBadgeProps) {
  if (!label) {
    return (
      <Badge colorPalette="gray" variant="outline">
        Pending
      </Badge>
    )
  }
  return (
    <Badge colorPalette={PALETTE[label]} variant="subtle" textTransform="capitalize">
      {label}
    </Badge>
  )
}
