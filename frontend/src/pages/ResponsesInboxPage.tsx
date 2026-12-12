import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { useParams } from 'react-router-dom'
import {
  Alert,
  Box,
  Button,
  Container,
  Field,
  Heading,
  HStack,
  Input,
  Spinner,
  Stack,
  Table,
  Text,
  chakra,
} from '@chakra-ui/react'
import { PageWrapper } from '../components/layout/PageWrapper'
import { ConfirmDelete } from '../components/responses/ConfirmDelete'
import { ResponseDetail } from '../components/responses/ResponseDetail'
import { SentimentBadge } from '../components/responses/SentimentBadge'
import { StarsDisplay } from '../components/responses/StarRatingInput'
import api from '../services/api'
import {
  deleteResponse,
  errorMessage,
  getResponse,
  listResponses,
  sentimentLabelOf,
} from '../services/responseService'
import type { Form, Paginated, ResponseFilters, ResponseRecord, SentimentLabel } from '../types'

const PAGE_SIZE = 10
const Select = chakra('select')

interface FilterState {
  date_from: string
  date_to: string
  rating: string
  sentiment: string
}

const EMPTY_FILTERS: FilterState = { date_from: '', date_to: '', rating: '', sentiment: '' }

function toQuery(f: FilterState, page: number): ResponseFilters {
  return {
    page,
    page_size: PAGE_SIZE,
    date_from: f.date_from || undefined,
    date_to: f.date_to || undefined,
    rating: f.rating ? Number(f.rating) : undefined,
    sentiment: (f.sentiment || undefined) as SentimentLabel | undefined,
  }
}

export default function ResponsesInboxPage() {
  const { id } = useParams()
  const formId = Number(id)
  const [draft, setDraft] = useState<FilterState>(EMPTY_FILTERS)
  const [applied, setApplied] = useState<FilterState>(EMPTY_FILTERS)
  const [page, setPage] = useState(1)
  const [data, setData] = useState<Paginated<ResponseRecord> | null>(null)
  const [form, setForm] = useState<Form | null>(null)
  const [loadedKey, setLoadedKey] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [selected, setSelected] = useState<ResponseRecord | null>(null)
  const [toDelete, setToDelete] = useState<number | null>(null)
  const [deleting, setDeleting] = useState(false)
  const [reload, setReload] = useState(0)

  useEffect(() => {
    api
      .get<Form>(`/forms/${formId}`)
      .then((res) => setForm(res.data))
      .catch(() => setForm(null))
  }, [formId])

  const requestKey = `${formId}|${JSON.stringify(applied)}|${page}|${reload}`
  const loading = loadedKey !== requestKey

  useEffect(() => {
    let active = true
    listResponses(formId, toQuery(applied, page))
      .then((res) => {
        if (!active) return
        setData(res)
        setError(null)
      })
      .catch((err: unknown) => {
        if (active) setError(errorMessage(err, 'Could not load responses.'))
      })
      .finally(() => {
        if (active) setLoadedKey(requestKey)
      })
    return () => {
      active = false
    }
  }, [formId, applied, page, reload, requestKey])

  const openDetail = useCallback(async (rid: number) => {
    try {
      setSelected(await getResponse(rid))
    } catch (err: unknown) {
      setError(errorMessage(err, 'Could not load response.'))
    }
  }, [])

  async function confirmDelete() {
    if (toDelete === null) return
    setDeleting(true)
    try {
      await deleteResponse(toDelete)
      setToDelete(null)
      setReload((n) => n + 1)
    } catch (err: unknown) {
      setError(errorMessage(err, 'Could not delete response.'))
      setToDelete(null)
    } finally {
      setDeleting(false)
    }
  }

  const totalPages = data ? Math.max(1, Math.ceil(data.total / (data.page_size || PAGE_SIZE))) : 1

  return (
    <PageWrapper>
      <Container maxW="6xl" py={{ base: '6', md: '10' }} px="4">
        <Stack gap="6">
          <Heading size="2xl">Responses{form ? `: ${form.title}` : ''}</Heading>

          <Box
            as="form"
            onSubmit={(e: FormEvent) => {
              e.preventDefault()
              setPage(1)
              setApplied(draft)
            }}
          >
            <Stack direction={{ base: 'column', md: 'row' }} gap="3" align={{ md: 'flex-end' }}>
              <Field.Root>
                <Field.Label>From</Field.Label>
                <Input
                  type="date"
                  value={draft.date_from}
                  onChange={(e) => setDraft({ ...draft, date_from: e.target.value })}
                />
              </Field.Root>
              <Field.Root>
                <Field.Label>To</Field.Label>
                <Input
                  type="date"
                  value={draft.date_to}
                  onChange={(e) => setDraft({ ...draft, date_to: e.target.value })}
                />
              </Field.Root>
              <Field.Root>
                <Field.Label>Rating</Field.Label>
                <Select
                  value={draft.rating}
                  onChange={(e) => setDraft({ ...draft, rating: e.target.value })}
                  h="10"
                  px="3"
                  rounded="md"
                  borderWidth="1px"
                  w="full"
                >
                  <option value="">Any</option>
                  {[1, 2, 3, 4, 5].map((n) => (
                    <option key={n} value={n}>
                      {n} star{n > 1 ? 's' : ''}
                    </option>
                  ))}
                </Select>
              </Field.Root>
              <Field.Root>
                <Field.Label>Sentiment</Field.Label>
                <Select
                  value={draft.sentiment}
                  onChange={(e) => setDraft({ ...draft, sentiment: e.target.value })}
                  h="10"
                  px="3"
                  rounded="md"
                  borderWidth="1px"
                  w="full"
                >
                  <option value="">Any</option>
                  <option value="positive">Positive</option>
                  <option value="neutral">Neutral</option>
                  <option value="negative">Negative</option>
                </Select>
              </Field.Root>
              <HStack>
                <Button type="submit" colorPalette="purple">
                  Apply
                </Button>
                <Button
                  variant="outline"
                  onClick={() => {
                    setDraft(EMPTY_FILTERS)
                    setApplied(EMPTY_FILTERS)
                    setPage(1)
                  }}
                >
                  Reset
                </Button>
              </HStack>
            </Stack>
          </Box>

          {error && (
            <Alert.Root status="error">
              <Alert.Indicator />
              <Alert.Title>{error}</Alert.Title>
            </Alert.Root>
          )}

          {loading && !data ? (
            <Box textAlign="center" py="10">
              <Spinner size="lg" />
            </Box>
          ) : data && data.items.length === 0 ? (
            <Text color="gray.500" textAlign="center" py="10">
              No responses found.
            </Text>
          ) : (
            data && (
              <Box overflowX="auto" opacity={loading ? 0.6 : 1}>
                <Table.Root size="md">
                  <Table.Header>
                    <Table.Row>
                      <Table.ColumnHeader>Date</Table.ColumnHeader>
                      <Table.ColumnHeader>Respondent</Table.ColumnHeader>
                      <Table.ColumnHeader>Rating</Table.ColumnHeader>
                      <Table.ColumnHeader>Sentiment</Table.ColumnHeader>
                      <Table.ColumnHeader textAlign="end">Actions</Table.ColumnHeader>
                    </Table.Row>
                  </Table.Header>
                  <Table.Body>
                    {data.items.map((r) => (
                      <Table.Row key={r.id}>
                        <Table.Cell>{new Date(r.submitted_at).toLocaleDateString()}</Table.Cell>
                        <Table.Cell>
                          {r.respondent_name || r.respondent_email || 'Anonymous'}
                        </Table.Cell>
                        <Table.Cell>
                          <StarsDisplay value={r.overall_rating} />
                        </Table.Cell>
                        <Table.Cell>
                          <SentimentBadge label={sentimentLabelOf(r)} />
                        </Table.Cell>
                        <Table.Cell textAlign="end">
                          <HStack justify="flex-end">
                            <Button size="sm" variant="outline" onClick={() => openDetail(r.id)}>
                              View
                            </Button>
                            <Button
                              size="sm"
                              colorPalette="red"
                              variant="outline"
                              onClick={() => setToDelete(r.id)}
                            >
                              Delete
                            </Button>
                          </HStack>
                        </Table.Cell>
                      </Table.Row>
                    ))}
                  </Table.Body>
                </Table.Root>
              </Box>
            )
          )}

          {data && data.total > 0 && (
            <HStack justify="space-between">
              <Text fontSize="sm">
                Page {page} of {totalPages} ({data.total} total)
              </Text>
              <HStack>
                <Button
                  size="sm"
                  variant="outline"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => p - 1)}
                >
                  Previous
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => p + 1)}
                >
                  Next
                </Button>
              </HStack>
            </HStack>
          )}
        </Stack>
      </Container>

      <ResponseDetail
        response={selected}
        questions={form?.questions ?? []}
        onClose={() => setSelected(null)}
      />
      <ConfirmDelete
        open={toDelete !== null}
        busy={deleting}
        onCancel={() => setToDelete(null)}
        onConfirm={confirmDelete}
      />
    </PageWrapper>
  )
}
