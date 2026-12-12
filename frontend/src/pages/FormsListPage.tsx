import { useEffect, useState } from 'react'
import { Alert, Button, Center, Container, Dialog, Flex, Heading, Portal, SimpleGrid, Spinner, Text } from '@chakra-ui/react'
import { Link as RouterLink } from 'react-router-dom'
import { FormCard } from '../components/forms/FormCard'
import { PageWrapper } from '../components/layout/PageWrapper'
import { GlassCard } from '../components/ui/GlassCard'
import { deleteForm, errorMessage, listForms } from '../services/formService'
import type { Form } from '../types'

export default function FormsListPage() {
  const [forms, setForms] = useState<Form[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [toDelete, setToDelete] = useState<Form | null>(null)
  const [deleting, setDeleting] = useState(false)

  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let cancelled = false
    listForms()
      .then((list) => {
        if (!cancelled) setForms(list)
      })
      .catch((err: unknown) => {
        if (!cancelled) setError(errorMessage(err, 'Could not load your forms.'))
      })
    return () => {
      cancelled = true
    }
  }, [attempt])

  const retry = () => {
    setError(null)
    setAttempt((n) => n + 1)
  }

  const confirmDelete = async () => {
    if (!toDelete) return
    setDeleting(true)
    try {
      await deleteForm(toDelete.id)
      setForms((prev) => prev?.filter((f) => f.id !== toDelete.id) ?? null)
      setToDelete(null)
    } catch (err) {
      setError(errorMessage(err, 'Could not delete the form.'))
      setToDelete(null)
    } finally {
      setDeleting(false)
    }
  }

  return (
    <PageWrapper>
      <Container maxW="6xl" py="8" px="4">
        <Flex justify="space-between" align="center" gap="3" mb="6" wrap="wrap">
          <Heading size="2xl">Forms</Heading>
          <Button asChild>
            <RouterLink to="/forms/new">New form</RouterLink>
          </Button>
        </Flex>
        {error && (
          <Alert.Root status="error" mb="4" role="alert">
            <Alert.Indicator />
            <Alert.Title>{error}</Alert.Title>
            <Button size="sm" ml="auto" onClick={retry}>
              Retry
            </Button>
          </Alert.Root>
        )}
        {!forms && !error && (
          <Center py="20">
            <Spinner size="xl" />
          </Center>
        )}
        {forms && forms.length === 0 && (
          <GlassCard textAlign="center" py="12">
            <Heading size="lg">No forms yet</Heading>
            <Text color="fg.muted" mt="2" mb="4">
              Create your first feedback form to start collecting responses.
            </Text>
            <Button asChild>
              <RouterLink to="/forms/new">Create a form</RouterLink>
            </Button>
          </GlassCard>
        )}
        {forms && forms.length > 0 && (
          <SimpleGrid columns={{ base: 1, md: 2, lg: 3 }} gap="6">
            {forms.map((form) => (
              <FormCard key={form.id} form={form} onDelete={setToDelete} />
            ))}
          </SimpleGrid>
        )}
      </Container>
      <Dialog.Root open={toDelete !== null} onOpenChange={(e) => !e.open && setToDelete(null)} role="alertdialog">
        <Portal>
          <Dialog.Backdrop />
          <Dialog.Positioner>
            <Dialog.Content mx="4">
              <Dialog.Header>
                <Dialog.Title>Delete form?</Dialog.Title>
              </Dialog.Header>
              <Dialog.Body>
                <Text>
                  &quot;{toDelete?.title}&quot; and all its responses will be permanently deleted. This cannot be
                  undone.
                </Text>
              </Dialog.Body>
              <Dialog.Footer>
                <Button variant="outline" onClick={() => setToDelete(null)} disabled={deleting}>
                  Cancel
                </Button>
                <Button colorPalette="red" onClick={() => void confirmDelete()} disabled={deleting}>
                  {deleting ? 'Deleting...' : 'Delete'}
                </Button>
              </Dialog.Footer>
            </Dialog.Content>
          </Dialog.Positioner>
        </Portal>
      </Dialog.Root>
    </PageWrapper>
  )
}
