import { Container } from '@chakra-ui/react'
import { useNavigate } from 'react-router-dom'
import { FormEditor } from '../components/forms/FormEditor'
import { newQuestion } from '../components/forms/newQuestion'
import { PageWrapper } from '../components/layout/PageWrapper'
import { createForm } from '../services/formService'
import type { FormInput } from '../types'

const INITIAL: FormInput = { title: '', description: null, status: 'draft', questions: [newQuestion(0)] }

export default function FormCreatePage() {
  const navigate = useNavigate()

  const submit = async (input: FormInput) => {
    const form = await createForm(input)
    navigate(`/forms/${form.id}`)
  }

  return (
    <PageWrapper>
      <Container maxW="3xl" py="8">
        <FormEditor heading="New form" initial={INITIAL} submitLabel="Create form" cancelTo="/forms" onSubmit={submit} />
      </Container>
    </PageWrapper>
  )
}
