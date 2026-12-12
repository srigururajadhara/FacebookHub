import { Button, Field, Flex, Input, NativeSelect } from '@chakra-ui/react'
import type { AnalyticsFilters, Form } from '../../types'

interface DashboardFiltersProps {
  filters: AnalyticsFilters
  forms: Pick<Form, 'id' | 'title'>[]
  onChange: (filters: AnalyticsFilters) => void
}

export function DashboardFilters({ filters, forms, onChange }: DashboardFiltersProps) {
  const hasFilters = filters.form_id !== undefined || !!filters.date_from || !!filters.date_to

  return (
    <Flex gap="4" wrap="wrap" align="flex-end" as="form" aria-label="Dashboard filters" onSubmit={(e) => e.preventDefault()}>
      <Field.Root w={{ base: 'full', sm: '56' }}>
        <Field.Label>Form</Field.Label>
        <NativeSelect.Root>
          <NativeSelect.Field
            value={filters.form_id ?? ''}
            onChange={(e) => onChange({ ...filters, form_id: e.target.value ? Number(e.target.value) : undefined })}
          >
            <option value="">All forms</option>
            {forms.map((f) => (
              <option key={f.id} value={f.id}>
                {f.title}
              </option>
            ))}
          </NativeSelect.Field>
          <NativeSelect.Indicator />
        </NativeSelect.Root>
      </Field.Root>
      <Field.Root w={{ base: 'full', sm: '44' }}>
        <Field.Label>From</Field.Label>
        <Input
          type="date"
          value={filters.date_from ?? ''}
          max={filters.date_to || undefined}
          onChange={(e) => onChange({ ...filters, date_from: e.target.value || undefined })}
        />
      </Field.Root>
      <Field.Root w={{ base: 'full', sm: '44' }}>
        <Field.Label>To</Field.Label>
        <Input
          type="date"
          value={filters.date_to ?? ''}
          min={filters.date_from || undefined}
          onChange={(e) => onChange({ ...filters, date_to: e.target.value || undefined })}
        />
      </Field.Root>
      {hasFilters && (
        <Button variant="ghost" onClick={() => onChange({})}>
          Clear
        </Button>
      )}
    </Flex>
  )
}
