import type { ChangeEvent } from 'react'
import { Field, Input } from '@chakra-ui/react'

interface TextFieldProps {
  label: string
  name: string
  type?: string
  value: string
  onChange: (value: string) => void
  error?: string | null
  autoComplete?: string
  disabled?: boolean
  placeholder?: string
}

export function TextField({ label, name, type = 'text', value, onChange, error, autoComplete, disabled, placeholder }: TextFieldProps) {
  return (
    <Field.Root invalid={Boolean(error)}>
      <Field.Label>{label}</Field.Label>
      <Input
        name={name}
        type={type}
        value={value}
        autoComplete={autoComplete}
        disabled={disabled}
        placeholder={placeholder}
        onChange={(e: ChangeEvent<HTMLInputElement>) => onChange(e.target.value)}
      />
      {error ? <Field.ErrorText>{error}</Field.ErrorText> : null}
    </Field.Root>
  )
}
