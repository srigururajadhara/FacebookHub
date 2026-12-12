import { Field, HStack, Textarea, chakra } from '@chakra-ui/react'
import type { Question } from '../../types'
import { StarRatingInput } from './StarRatingInput'

interface QuestionFieldProps {
  question: Question
  value: string
  error: string | null
  onChange: (value: string) => void
}

function ChoiceButton({
  label,
  selected,
  onClick,
}: {
  label: string
  selected: boolean
  onClick: () => void
}) {
  return (
    <chakra.button
      type="button"
      role="radio"
      aria-checked={selected}
      onClick={onClick}
      px="4"
      minH="11"
      rounded="lg"
      borderWidth="1px"
      cursor="pointer"
      borderColor={selected ? 'purple.500' : 'gray.300'}
      bg={selected ? 'purple.500' : 'white'}
      color={selected ? 'white' : 'gray.800'}
      textAlign="left"
    >
      {label}
    </chakra.button>
  )
}

export function QuestionField({ question, value, error, onChange }: QuestionFieldProps) {
  let control
  switch (question.type) {
    case 'rating':
      control = (
        <StarRatingInput
          label={question.text}
          value={Number(value) || 0}
          onChange={(n) => onChange(n ? String(n) : '')}
        />
      )
      break
    case 'multiple_choice':
      control = (
        <chakra.div display="flex" flexDirection="column" gap="2" role="radiogroup">
          {(question.options ?? []).map((opt) => (
            <ChoiceButton
              key={opt}
              label={opt}
              selected={value === opt}
              onClick={() => onChange(opt)}
            />
          ))}
        </chakra.div>
      )
      break
    case 'yes_no':
      control = (
        <HStack gap="2" role="radiogroup">
          {['Yes', 'No'].map((opt) => (
            <ChoiceButton
              key={opt}
              label={opt}
              selected={value === opt}
              onClick={() => onChange(opt)}
            />
          ))}
        </HStack>
      )
      break
    default:
      control = (
        <Textarea
          value={value}
          rows={4}
          onChange={(e) => onChange(e.target.value)}
          placeholder="Type your answer"
        />
      )
  }
  return (
    <Field.Root invalid={error !== null} required={question.required}>
      <Field.Label fontSize="md">
        {question.text}
        {question.required && <Field.RequiredIndicator />}
      </Field.Label>
      {control}
      {error && <Field.ErrorText>{error}</Field.ErrorText>}
    </Field.Root>
  )
}
