import { useEffect, useState } from 'react'
import {
  Alert,
  Button,
  Center,
  Container,
  Field,
  Flex,
  Heading,
  NativeSelect,
  SimpleGrid,
  Spinner,
  Stack,
  Text,
} from '@chakra-ui/react'
import { Link as RouterLink, useParams } from 'react-router-dom'
import { QRCodePanel } from '../components/forms/QRCodePanel'
import { ShareLinkCopy } from '../components/forms/ShareLinkCopy'
import { StatusBadge } from '../components/forms/StatusBadge'
import { PageWrapper } from '../components/layout/PageWrapper'
import { GlassCard } from '../components/ui/GlassCard'
import { errorMessage, formToInput, getForm, updateForm } from '../services/formService'
import type { Form, FormStatus } from '../types'

export default function FormDetailPage() {
  const { id } = useParams()
  const formId = Number(id)
  const [form, setForm] = useState<Form | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [statusError, setStatusError] = useState<string | null>(null)
  const [updating, setUpdating] = useState(false)

  useEffect(() => {
    let cancelled = false
    getForm(formId)
      .then((f) => {
        if (!cancelled) setForm(f)
      })
      .catch((err: unknown) => {
        if (!cancelled) setError(errorMessage(err, 'Could not load the form.'))
      })
    return () => {
      cancelled = true
    }
  }, [formId])

  const changeStatus = async (status: FormStatus) => {
    if (!form) return
    setUpdating(true)
    setStatusError(null)
    try {
      setForm(await updateForm(form.id, { ...formToInput(form), status }))
    } catch (err) {
      setStatusError(errorMessage(err, 'Could not update status.'))
    } finally {
      setUpdating(false)
    }
  }

  return (
    <PageWrapper>
      <Container maxW="6xl" py="8" px="4">
        {error ? (
          <Alert.Root status="error" role="alert">
            <Alert.Indicator />
            <Alert.Title>{error}</Alert.Title>
            <Button asChild size="sm" ml="auto">
              <RouterLink to="/forms">Back to forms</RouterLink>
            </Button>
          </Alert.Root>
        ) : !form ? (
          <Center py="20">
            <Spinner size="xl" />
          </Center>
        ) : (
          <Stack gap="6">
            <Flex justify="space-between" align="start" gap="3" wrap="wrap">
              <Stack gap="1">
                <Flex align="center" gap="3" wrap="wrap">
                  <Heading size="2xl">{form.title}</Heading>
                  <StatusBadge status={form.status} />
                </Flex>
                {form.description && <Text color="fg.muted">{form.description}</Text>}
              </Stack>
              <Flex gap="2" wrap="wrap">
                <Button asChild variant="outline">
                  <RouterLink to="/forms">All forms</RouterLink>
                </Button>
                <Button asChild variant="outline">
                  <RouterLink to={`/forms/${form.id}/responses`}>Responses</RouterLink>
                </Button>
                <Button asChild>
                  <RouterLink to={`/forms/${form.id}/edit`}>Edit</RouterLink>
                </Button>
              </Flex>
            </Flex>

            <SimpleGrid columns={{ base: 1, lg: 2 }} gap="6">
              <Stack gap="6">
                <GlassCard>
                  <Stack gap="3">
                    <Heading size="md">Share</Heading>
                    <ShareLinkCopy slug={form.slug} />
                    {form.status !== 'active' && (
                      <Text fontSize="sm" color="fg.muted">
                        This form is {form.status}. Set it to active to accept responses.
                      </Text>
                    )}
                  </Stack>
                </GlassCard>
                <GlassCard>
                  <Stack gap="3">
                    <Heading size="md">Status</Heading>
                    {statusError && (
                      <Alert.Root status="error" role="alert">
                        <Alert.Indicator />
                        <Alert.Title>{statusError}</Alert.Title>
                      </Alert.Root>
                    )}
                    <Field.Root maxW="16rem">
                      <Field.Label>Form status</Field.Label>
                      <NativeSelect.Root disabled={updating}>
                        <NativeSelect.Field
                          value={form.status}
                          onChange={(e) => void changeStatus(e.target.value as FormStatus)}
                        >
                          <option value="draft">Draft</option>
                          <option value="active">Active</option>
                          <option value="closed">Closed</option>
                        </NativeSelect.Field>
                        <NativeSelect.Indicator />
                      </NativeSelect.Root>
                    </Field.Root>
                  </Stack>
                </GlassCard>
              </Stack>
              <GlassCard>
                <Stack gap="3" align="center">
                  <Heading size="md">QR code</Heading>
                  <QRCodePanel formId={form.id} slug={form.slug} />
                </Stack>
              </GlassCard>
            </SimpleGrid>

            <GlassCard>
              <Stack gap="3">
                <Heading size="md">Questions ({form.questions.length})</Heading>
                {form.questions.map((q, i) => (
                  <Flex key={q.id} gap="3" align="baseline">
                    <Text fontWeight="semibold">{i + 1}.</Text>
                    <Stack gap="0">
                      <Text>
                        {q.text}
                        {q.required && ' *'}
                      </Text>
                      <Text fontSize="sm" color="fg.muted">
                        {q.type.replace('_', ' ')}
                        {q.options && q.options.length > 0 ? `: ${q.options.join(', ')}` : ''}
                      </Text>
                    </Stack>
                  </Flex>
                ))}
              </Stack>
            </GlassCard>
          </Stack>
        )}
      </Container>
    </PageWrapper>
  )
}
