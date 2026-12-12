import { Badge } from '@chakra-ui/react'
import type { FormStatus } from '../../types'

const PALETTE: Record<FormStatus, string> = {
  draft: 'gray',
  active: 'green',
  closed: 'red',
}

export function StatusBadge({ status }: { status: FormStatus }) {
  return (
    <Badge colorPalette={PALETTE[status]} textTransform="capitalize" rounded="full" px="2">
      {status}
    </Badge>
  )
}
