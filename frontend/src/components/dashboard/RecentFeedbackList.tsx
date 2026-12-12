import { Box, Flex, Text } from '@chakra-ui/react'
import type { DashboardRecentItem } from '../../types'
import { SentimentBadge } from '../responses/SentimentBadge'

function formatDate(iso: string): string {
  const d = new Date(iso)
  return Number.isNaN(d.getTime()) ? iso : d.toLocaleDateString(undefined, { dateStyle: 'medium' })
}

export function RecentFeedbackList({ items }: { items: DashboardRecentItem[] }) {
  return (
    <Box as="ul" listStyleType="none" m="0" p="0">
      {items.map((item) => (
        <Box as="li" key={item.id} py="3" borderTopWidth="1px" borderColor="blackAlpha.200" _first={{ borderTopWidth: 0 }}>
          <Flex justify="space-between" align="center" gap="3" wrap="wrap">
            <Text fontWeight="semibold" lineClamp={1}>
              {item.form_title}
            </Text>
            <SentimentBadge label={item.sentiment_label} />
          </Flex>
          <Text mt="1" lineClamp={2}>
            {item.summary_or_text_snippet || 'No comment left.'}
          </Text>
          <Text mt="1" fontSize="sm" color="gray.600">
            {item.overall_rating !== null ? `${item.overall_rating}/5 · ` : ''}
            {formatDate(item.submitted_at)}
          </Text>
        </Box>
      ))}
    </Box>
  )
}
