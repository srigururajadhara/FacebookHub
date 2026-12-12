import { Box, Button, Flex, Heading, Text } from '@chakra-ui/react'
import { Link as RouterLink } from 'react-router-dom'
import { formatDate } from '../../lib/utils'
import type { Form } from '../../types'
import { GlassCard } from '../ui/GlassCard'
import { StatusBadge } from './StatusBadge'

interface FormCardProps {
  form: Form
  onDelete: (form: Form) => void
}

export function FormCard({ form, onDelete }: FormCardProps) {
  const questionCount = form.question_count ?? form.questions.length
  return (
    <GlassCard h="full">
      <Flex direction="column" gap="3" h="full">
        <Flex justify="space-between" align="start" gap="2">
          <Heading size="md" lineClamp={2}>
            {form.title}
          </Heading>
          <StatusBadge status={form.status} />
        </Flex>
        {form.description && (
          <Text color="fg.muted" lineClamp={2}>
            {form.description}
          </Text>
        )}
        <Box flex="1" />
        <Text fontSize="sm" color="fg.muted">
          {questionCount} question{questionCount === 1 ? '' : 's'} · Updated{' '}
          {formatDate(form.updated_at)}
        </Text>
        <Flex gap="2" wrap="wrap">
          <Button asChild size="sm">
            <RouterLink to={`/forms/${form.id}`}>View</RouterLink>
          </Button>
          <Button asChild size="sm" variant="outline">
            <RouterLink to={`/forms/${form.id}/edit`}>Edit</RouterLink>
          </Button>
          <Button size="sm" variant="ghost" colorPalette="red" onClick={() => onDelete(form)}>
            Delete
          </Button>
        </Flex>
      </Flex>
    </GlassCard>
  )
}
