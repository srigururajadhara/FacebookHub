import { useEffect, useState } from 'react'
import { Alert, Button, Center, Container, Spinner } from '@chakra-ui/react'
import { Link as RouterLink, useNavigate, useParams } from 'react-router-dom'
import { FormEditor } from '../components/forms/FormEditor'
import { PageWrapper } from '../components/layout/PageWrapper'
import { errorMessage, formToInput, getForm, updateForm } from '../services/formService'
import type { FormInput } from '../types'

export default function FormEditPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const formId = Number(id)
  const [initial, setInitial] = useState<FormInput | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    getForm(formId)
      .then((form) => {
        if (!cancelled) setInitial(formToInput(form))
      })
      .catch((err: unknown) => {
        if (!cancelled) setError(errorMessage(err, 'Could not load the form.'))
      })
    return () => {
      cancelled = true
    }
  }, [formId])

  const submit = async (input: FormInput) => {
    await updateForm(formId, input)
    navigate(`/forms/${formId}`)
  }

  return (
    <PageWrapper>
      <Container maxW="3xl" py="8">
        {error ? (
          <Alert.Root status="error" role="alert">
            <Alert.Indicator />
            <Alert.Title>{error}</Alert.Title>
            <Button asChild size="sm" ml="auto">
              <RouterLink to="/forms">Back to forms</RouterLink>
            </Button>
          </Alert.Root>
        ) : !initial ? (
          <Center py="20">
            <Spinner size="xl" />
          </Center>
        ) : (
          <FormEditor
            heading="Edit form"
            initial={initial}
            submitLabel="Save changes"
            cancelTo={`/forms/${formId}`}
            onSubmit={submit}
          />
        )}
      </Container>
    </PageWrapper>
  )
}
