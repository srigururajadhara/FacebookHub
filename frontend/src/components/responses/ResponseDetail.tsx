import { Box, Button, Dialog, HStack, Portal, Stack, Text } from '@chakra-ui/react'
import type { Question, ResponseRecord } from '../../types'
import { sentimentLabelOf } from '../../services/responseService'
import { SentimentBadge } from './SentimentBadge'
import { StarsDisplay } from './StarRatingInput'

interface ResponseDetailProps {
  response: ResponseRecord | null
  questions: Question[]
  onClose: () => void
}

export function ResponseDetail({ response, questions, onClose }: ResponseDetailProps) {
  const summary =
    response && typeof response.sentiment === 'object' && response.sentiment
      ? response.sentiment.summary
      : null
  return (
    <Dialog.Root
      open={response !== null}
      onOpenChange={(e) => {
        if (!e.open) onClose()
      }}
      placement="center"
      scrollBehavior="inside"
    >
      <Portal>
        <Dialog.Backdrop />
        <Dialog.Positioner>
          <Dialog.Content mx="4">
            <Dialog.Header>
              <Dialog.Title>Response #{response?.id}</Dialog.Title>
            </Dialog.Header>
            <Dialog.Body>
              {response && (
                <Stack gap="4">
                  <HStack gap="3" wrap="wrap">
                    <SentimentBadge label={sentimentLabelOf(response)} />
                    <StarsDisplay value={response.overall_rating} />
                    <Text fontSize="sm" color="gray.500">
                      {new Date(response.submitted_at).toLocaleString()}
                    </Text>
                  </HStack>
                  {(response.respondent_name || response.respondent_email) && (
                    <Text fontSize="sm">
                      {response.respondent_name} {response.respondent_email}
                    </Text>
                  )}
                  {summary && <Text fontStyle="italic">{summary}</Text>}
                  {response.answers.map((a) => {
                    const q = questions.find((x) => x.id === a.question_id)
                    return (
                      <Box key={a.id ?? a.question_id}>
                        <Text fontWeight="semibold" fontSize="sm">
                          {q?.text ?? `Question ${a.question_id}`}
                        </Text>
                        <Text>{a.value}</Text>
                      </Box>
                    )
                  })}
                </Stack>
              )}
            </Dialog.Body>
            <Dialog.Footer>
              <Button variant="outline" onClick={onClose}>
                Close
              </Button>
            </Dialog.Footer>
          </Dialog.Content>
        </Dialog.Positioner>
      </Portal>
    </Dialog.Root>
  )
}
