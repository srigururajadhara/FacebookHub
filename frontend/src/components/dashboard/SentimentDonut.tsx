import { Box, Flex, Text } from '@chakra-ui/react'
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts'
import type { DashboardSentiment, DashboardSentimentKey } from '../../types'

const META: { key: DashboardSentimentKey; label: string; color: string }[] = [
  { key: 'positive', label: 'Positive', color: '#2f855a' },
  { key: 'neutral', label: 'Neutral', color: '#718096' },
  { key: 'negative', label: 'Negative', color: '#c53030' },
  { key: 'unanalyzed', label: 'Unanalyzed', color: '#cbd5e0' },
]

export function SentimentDonut({ sentiment }: { sentiment: DashboardSentiment }) {
  const data = META.map((m) => ({ ...m, value: sentiment[m.key].count })).filter((d) => d.value > 0)
  const summary = META.map((m) => `${m.label} ${sentiment[m.key].percentage}%`).join(', ')

  return (
    <Flex direction={{ base: 'column', md: 'row' }} align="center" gap="6">
      <Box w="full" maxW="56" h="56" role="img" aria-label={`Sentiment breakdown: ${summary}`}>
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie data={data} dataKey="value" nameKey="label" innerRadius="60%" outerRadius="90%" paddingAngle={2}>
              {data.map((d) => (
                <Cell key={d.key} fill={d.color} />
              ))}
            </Pie>
            <Tooltip />
          </PieChart>
        </ResponsiveContainer>
      </Box>
      <Box as="ul" listStyleType="none" m="0" p="0" flex="1" w="full">
        {META.map((m) => (
          <Flex as="li" key={m.key} align="center" gap="3" py="1">
            <Box w="3" h="3" rounded="sm" bg={m.color} flexShrink={0} aria-hidden />
            <Text flex="1">{m.label}</Text>
            <Text fontWeight="semibold">
              {sentiment[m.key].percentage}% ({sentiment[m.key].count})
            </Text>
          </Flex>
        ))}
      </Box>
    </Flex>
  )
}
