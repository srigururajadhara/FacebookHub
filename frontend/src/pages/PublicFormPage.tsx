import { useEffect, useState, type FormEvent } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { Alert, Box, Container, Field, chakra, Heading, Input, Spinner, Stack, Text } from '@chakra-ui/react'
import { PageWrapper } from '../components/layout/PageWrapper'
import { GradientButton } from '../components/ui/GradientButton'
import { QuestionField } from '../components/responses/QuestionField'
import { StarRatingInput } from '../components/responses/StarRatingInput'
import { errorMessage, getPublicForm, submitPublicResponse } from '../services/responseService'
import type { PublicForm } from '../types'

export default function PublicFormPage() {
  const { slug = '' } = useParams()
  const navigate = useNavigate()
  const [form, setForm] = useState<PublicForm | null>(null)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [values, setValues] = useState<Record<number, string>>({})
  const [errors, setErrors] = useState<Record<number, string>>({})
  const [overall, setOverall] = useState(0)
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState<string | null>(null)

  useEffect(() => {
    let active = true
    getPublicForm(slug)
      .then((f) => {
        if (active) setForm(f)
      })
      .catch((err: unknown) => {
        if (active) setLoadError(errorMessage(err, 'This form is unavailable.'))
      })
    return () => {
      active = false
    }
  }, [slug])

  const hasRatingQuestion = form?.questions.some((q) => q.type === 'rating') ?? false

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if (!form) return
    const nextErrors: Record<number, string> = {}
    for (const q of form.questions) {
      if (q.required && !(values[q.id] ?? '').trim()) {
        nextErrors[q.id] = 'This question is required.'
      }
    }
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) return
    setSubmitting(true)
    setSubmitError(null)
    try {
      await submitPublicResponse(slug, {
        overall_rating: overall || undefined,
        respondent_name: name.trim() || undefined,
        respondent_email: email.trim() || undefined,
        answers: form.questions
          .filter((q) => (values[q.id] ?? '').trim() !== '')
          .map((q) => ({ question_id: q.id, value: values[q.id] })),
      })
      navigate(`/f/${slug}/thanks`)
    } catch (err: unknown) {
      setSubmitError(errorMessage(err, 'Could not submit your feedback. Please try again.'))
      setSubmitting(false)
    }
  }

  return (
    <PageWrapper>
      <Container maxW="xl" py={{ base: '6', md: '12' }} px="4">
        {loadError && (
          <Alert.Root status="error">
            <Alert.Indicator />
            <Alert.Title>{loadError}</Alert.Title>
          </Alert.Root>
        )}
        {!form && !loadError && (
          <Box textAlign="center" py="20">
            <Spinner size="lg" />
          </Box>
        )}
        {form && (
          <chakra.form onSubmit={handleSubmit} noValidate>
            <Stack gap="6">
              <Box>
                <Heading size="2xl">{form.title}</Heading>
                {form.description && <Text mt="2">{form.description}</Text>}
              </Box>
              {!hasRatingQuestion && (
                <Field.Root>
                  <Field.Label fontSize="md">Overall rating</Field.Label>
                  <StarRatingInput label="Overall rating" value={overall} onChange={setOverall} />
                </Field.Root>
              )}
              {[...form.questions]
                .sort((a, b) => a.order - b.order)
                .map((q) => (
                  <QuestionField
                    key={q.id}
                    question={q}
                    value={values[q.id] ?? ''}
                    error={errors[q.id] ?? null}
                    onChange={(v) => {
                      setValues((prev) => ({ ...prev, [q.id]: v }))
                      if (q.type === 'rating' && !hasRatingQuestionBefore(form, q.id)) {
                        setOverall(Number(v) || 0)
                      }
                    }}
                  />
                ))}
              <Field.Root>
                <Field.Label>Name (optional)</Field.Label>
                <Input value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" />
              </Field.Root>
              <Field.Root>
                <Field.Label>Email (optional)</Field.Label>
                <Input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  autoComplete="email"
                />
              </Field.Root>
              {submitError && (
                <Alert.Root status="error">
                  <Alert.Indicator />
                  <Alert.Title>{submitError}</Alert.Title>
                </Alert.Root>
              )}
              <GradientButton type="submit" disabled={submitting}>
                {submitting ? 'Submitting...' : 'Submit feedback'}
              </GradientButton>
            </Stack>
          </chakra.form>
        )}
      </Container>
    </PageWrapper>
  )
}

function hasRatingQuestionBefore(form: PublicForm, id: number): boolean {
  const first = form.questions.find((q) => q.type === 'rating')
  return first?.id !== id
}
