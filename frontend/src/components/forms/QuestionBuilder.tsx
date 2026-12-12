import { Button, Checkbox, Field, Flex, Input, NativeSelect, Stack, Text, Textarea } from '@chakra-ui/react'
import type { QuestionInput, QuestionType } from '../../types'
import { GlassCard } from '../ui/GlassCard'
import { newQuestion } from './newQuestion'

const TYPE_LABELS: Record<QuestionType, string> = {
  rating: 'Rating (1-5)',
  text: 'Free text',
  multiple_choice: 'Multiple choice',
  yes_no: 'Yes / No',
}

interface QuestionBuilderProps {
  questions: QuestionInput[]
  onChange: (questions: QuestionInput[]) => void
}

export function QuestionBuilder({ questions, onChange }: QuestionBuilderProps) {
  const update = (index: number, patch: Partial<QuestionInput>) => {
    onChange(questions.map((q, i) => (i === index ? { ...q, ...patch } : q)))
  }

  const reindex = (list: QuestionInput[]) => list.map((q, i) => ({ ...q, order: i }))

  const move = (index: number, delta: number) => {
    const target = index + delta
    if (target < 0 || target >= questions.length) return
    const next = [...questions]
    const [item] = next.splice(index, 1)
    next.splice(target, 0, item)
    onChange(reindex(next))
  }

  const remove = (index: number) => onChange(reindex(questions.filter((_, i) => i !== index)))

  const changeType = (index: number, type: QuestionType) => {
    update(index, { type, options: type === 'multiple_choice' ? ['', ''] : null })
  }

  const updateOption = (qIndex: number, oIndex: number, value: string) => {
    const options = (questions[qIndex].options ?? []).map((o, i) => (i === oIndex ? value : o))
    update(qIndex, { options })
  }

  const addOption = (qIndex: number) => {
    update(qIndex, { options: [...(questions[qIndex].options ?? []), ''] })
  }

  const removeOption = (qIndex: number, oIndex: number) => {
    update(qIndex, { options: (questions[qIndex].options ?? []).filter((_, i) => i !== oIndex) })
  }

  return (
    <Stack gap="4">
      {questions.length === 0 && <Text color="fg.muted">No questions yet. Add your first one below.</Text>}
      {questions.map((q, i) => (
        <GlassCard key={i}>
          <Stack gap="3">
            <Flex justify="space-between" align="center" gap="2" wrap="wrap">
              <Text fontWeight="semibold">Question {i + 1}</Text>
              <Flex gap="1">
                <Button size="xs" variant="outline" aria-label="Move up" onClick={() => move(i, -1)} disabled={i === 0}>
                  Up
                </Button>
                <Button
                  size="xs"
                  variant="outline"
                  aria-label="Move down"
                  onClick={() => move(i, 1)}
                  disabled={i === questions.length - 1}
                >
                  Down
                </Button>
                <Button size="xs" variant="ghost" colorPalette="red" onClick={() => remove(i)}>
                  Remove
                </Button>
              </Flex>
            </Flex>
            <Field.Root required>
              <Field.Label>Question text</Field.Label>
              <Textarea value={q.text} rows={2} onChange={(e) => update(i, { text: e.target.value })} />
            </Field.Root>
            <Flex gap="4" direction={{ base: 'column', md: 'row' }} align={{ md: 'end' }}>
              <Field.Root maxW={{ md: '16rem' }}>
                <Field.Label>Type</Field.Label>
                <NativeSelect.Root>
                  <NativeSelect.Field
                    value={q.type}
                    onChange={(e) => changeType(i, e.target.value as QuestionType)}
                  >
                    {(Object.keys(TYPE_LABELS) as QuestionType[]).map((t) => (
                      <option key={t} value={t}>
                        {TYPE_LABELS[t]}
                      </option>
                    ))}
                  </NativeSelect.Field>
                  <NativeSelect.Indicator />
                </NativeSelect.Root>
              </Field.Root>
              <Checkbox.Root checked={q.required} onCheckedChange={(e) => update(i, { required: e.checked === true })}>
                <Checkbox.HiddenInput />
                <Checkbox.Control />
                <Checkbox.Label>Required</Checkbox.Label>
              </Checkbox.Root>
            </Flex>
            {q.type === 'multiple_choice' && (
              <Stack gap="2">
                <Text fontSize="sm" fontWeight="medium">
                  Options
                </Text>
                {(q.options ?? []).map((opt, o) => (
                  <Flex key={o} gap="2">
                    <Input
                      value={opt}
                      placeholder={`Option ${o + 1}`}
                      aria-label={`Option ${o + 1}`}
                      onChange={(e) => updateOption(i, o, e.target.value)}
                    />
                    <Button
                      variant="ghost"
                      colorPalette="red"
                      onClick={() => removeOption(i, o)}
                      disabled={(q.options ?? []).length <= 2}
                    >
                      Remove
                    </Button>
                  </Flex>
                ))}
                <Button size="sm" variant="outline" alignSelf="start" onClick={() => addOption(i)}>
                  Add option
                </Button>
              </Stack>
            )}
          </Stack>
        </GlassCard>
      ))}
      <Button variant="outline" alignSelf="start" onClick={() => onChange([...questions, newQuestion(questions.length)])}>
        Add question
      </Button>
    </Stack>
  )
}
