import { useState, type FormEvent } from 'react'
import { Alert, Button, Field, Flex, Heading, Input, NativeSelect, Stack, Textarea } from '@chakra-ui/react'
import { useNavigate } from 'react-router-dom'
import { errorMessage } from '../../services/formService'
import type { FormInput, FormStatus } from '../../types'
import { GradientButton } from '../ui/GradientButton'
import { QuestionBuilder } from './QuestionBuilder'

interface FormEditorProps {
  heading: string
  initial: FormInput
  submitLabel: string
  cancelTo: string
  onSubmit: (input: FormInput) => Promise<void>
}

function validate(input: FormInput): string | null {
  if (!input.title.trim()) return 'Title is required.'
  if (input.questions.length === 0) return 'Add at least one question.'
  for (const [i, q] of input.questions.entries()) {
    if (!q.text.trim()) return `Question ${i + 1} needs text.`
    if (q.type === 'multiple_choice' && (q.options ?? []).filter((o) => o.trim()).length < 2) {
      return `Question ${i + 1} needs at least two options.`
    }
  }
  return null
}

export function FormEditor({ heading, initial, submitLabel, cancelTo, onSubmit }: FormEditorProps) {
  const navigate = useNavigate()
  const [value, setValue] = useState<FormInput>(initial)
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    const problem = validate(value)
    if (problem) {
      setError(problem)
      return
    }
    setError(null)
    setSaving(true)
    try {
      await onSubmit({
        ...value,
        title: value.title.trim(),
        description: value.description?.trim() ? value.description.trim() : null,
        questions: value.questions.map((q) => ({
          ...q,
          text: q.text.trim(),
          options: q.type === 'multiple_choice' ? (q.options ?? []).map((o) => o.trim()).filter(Boolean) : null,
        })),
      })
    } catch (err) {
      setError(errorMessage(err, 'Could not save the form. Please try again.'))
      setSaving(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate>
      <Stack gap="6">
        <Heading size="2xl">{heading}</Heading>
        {error && (
          <Alert.Root status="error" role="alert">
            <Alert.Indicator />
            <Alert.Title>{error}</Alert.Title>
          </Alert.Root>
        )}
        <Field.Root required>
          <Field.Label>Title</Field.Label>
          <Input value={value.title} maxLength={200} onChange={(e) => setValue({ ...value, title: e.target.value })} />
        </Field.Root>
        <Field.Root>
          <Field.Label>Description</Field.Label>
          <Textarea
            value={value.description ?? ''}
            rows={3}
            onChange={(e) => setValue({ ...value, description: e.target.value })}
          />
        </Field.Root>
        <Field.Root maxW={{ md: '16rem' }}>
          <Field.Label>Status</Field.Label>
          <NativeSelect.Root>
            <NativeSelect.Field
              value={value.status}
              onChange={(e) => setValue({ ...value, status: e.target.value as FormStatus })}
            >
              <option value="draft">Draft</option>
              <option value="active">Active</option>
              <option value="closed">Closed</option>
            </NativeSelect.Field>
            <NativeSelect.Indicator />
          </NativeSelect.Root>
        </Field.Root>
        <Heading size="lg">Questions</Heading>
        <QuestionBuilder questions={value.questions} onChange={(questions) => setValue({ ...value, questions })} />
        <Flex gap="3" direction={{ base: 'column-reverse', sm: 'row' }} justify="flex-end">
          <Button variant="outline" onClick={() => navigate(cancelTo)} disabled={saving}>
            Cancel
          </Button>
          <GradientButton type="submit" disabled={saving}>
            {saving ? 'Saving...' : submitLabel}
          </GradientButton>
        </Flex>
      </Stack>
    </form>
  )
}
