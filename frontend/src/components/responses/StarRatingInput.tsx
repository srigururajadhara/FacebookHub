import { HStack, chakra } from '@chakra-ui/react'

interface StarRatingInputProps {
  value: number
  onChange: (value: number) => void
  label: string
}

const STARS = [1, 2, 3, 4, 5]

export function StarRatingInput({ value, onChange, label }: StarRatingInputProps) {
  return (
    <HStack gap="1" role="radiogroup" aria-label={label}>
      {STARS.map((n) => (
        <chakra.button
          key={n}
          type="button"
          role="radio"
          aria-checked={value === n}
          aria-label={`${n} star${n > 1 ? 's' : ''}`}
          onClick={() => onChange(n === value ? 0 : n)}
          fontSize="3xl"
          lineHeight="1"
          minW="11"
          minH="11"
          cursor="pointer"
          color={n <= value ? 'yellow.400' : 'gray.300'}
          bg="transparent"
        >
          {n <= value ? '★' : '☆'}
        </chakra.button>
      ))}
    </HStack>
  )
}

export function StarsDisplay({ value }: { value: number | null }) {
  if (value === null || value === undefined) return <chakra.span color="gray.500">-</chakra.span>
  return (
    <chakra.span color="yellow.500" aria-label={`${value} out of 5`}>
      {'★'.repeat(value)}
      <chakra.span color="gray.300">{'★'.repeat(Math.max(0, 5 - value))}</chakra.span>
    </chakra.span>
  )
}
