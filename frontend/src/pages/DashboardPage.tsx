import { useCallback, useState } from 'react'
import { Box, Container, Flex, Heading, SimpleGrid } from '@chakra-ui/react'
import { PageWrapper } from '../components/layout/PageWrapper'
import { GlassCard } from '../components/ui/GlassCard'
import { DashboardFilters } from '../components/dashboard/DashboardFilters'
import { RecentFeedbackList } from '../components/dashboard/RecentFeedbackList'
import { ChartHeading, IntervalToggle, ResponsesLineChart } from '../components/dashboard/ResponsesLineChart'
import { SentimentDonut } from '../components/dashboard/SentimentDonut'
import { StatCard } from '../components/dashboard/StatCard'
import { useAsync } from '../components/dashboard/useAsync'
import { WidgetState } from '../components/dashboard/WidgetState'
import { getFormOptions, getOverview, getTrends } from '../services/analyticsService'
import type { AnalyticsFilters, TrendInterval } from '../types'

export default function DashboardPage() {
  const [filters, setFilters] = useState<AnalyticsFilters>({})
  const [interval, setInterval] = useState<TrendInterval>('day')

  const { form_id, date_from, date_to } = filters
  const loadForms = useCallback(() => getFormOptions(), [])
  const loadOverview = useCallback(() => getOverview({ form_id, date_from, date_to }), [form_id, date_from, date_to])
  const loadTrends = useCallback(
    () => getTrends({ form_id, date_from, date_to }, interval),
    [form_id, date_from, date_to, interval],
  )
  const forms = useAsync(loadForms)
  const overview = useAsync(loadOverview)
  const trends = useAsync(loadTrends)

  const data = overview.data
  const total = data?.total_responses ?? 0

  return (
    <PageWrapper>
      <Container maxW="6xl" py="8" px="4">
        <Flex direction="column" gap="6">
          <Heading as="h1">Dashboard</Heading>
          <DashboardFilters filters={filters} forms={forms.data ?? []} onChange={setFilters} />

          <SimpleGrid columns={{ base: 1, sm: 2 }} gap="6">
            <StatCard
              label="Total responses"
              value={String(total)}
              loading={overview.loading}
              error={overview.error}
            />
            <StatCard
              label="Average rating"
              value={data?.average_rating != null ? data.average_rating.toFixed(1) : 'N/A'}
              hint={data?.average_rating != null ? 'out of 5' : 'No ratings yet'}
              loading={overview.loading}
              error={overview.error}
            />
          </SimpleGrid>

          <SimpleGrid columns={{ base: 1, lg: 2 }} gap="6">
            <GlassCard>
              <Box mb="4">
                <ChartHeading>Sentiment</ChartHeading>
              </Box>
              <WidgetState
                loading={overview.loading}
                error={overview.error}
                empty={total === 0}
                emptyMessage="No responses match these filters."
                onRetry={overview.retry}
              >
                {data && <SentimentDonut sentiment={data.sentiment} />}
              </WidgetState>
            </GlassCard>

            <GlassCard>
              <Flex justify="space-between" align="center" mb="4" gap="3">
                <ChartHeading>Responses over time</ChartHeading>
                <IntervalToggle value={interval} onChange={setInterval} />
              </Flex>
              <WidgetState
                loading={trends.loading}
                error={trends.error}
                empty={(trends.data ?? []).length === 0}
                emptyMessage="No responses in this period."
                onRetry={trends.retry}
              >
                <ResponsesLineChart points={trends.data ?? []} />
              </WidgetState>
            </GlassCard>
          </SimpleGrid>

          <GlassCard>
            <Box mb="4">
              <ChartHeading>Recent feedback</ChartHeading>
            </Box>
            <WidgetState
              loading={overview.loading}
              error={overview.error}
              empty={(data?.recent_feedback ?? []).length === 0}
              emptyMessage="No feedback yet."
              onRetry={overview.retry}
            >
              <RecentFeedbackList items={data?.recent_feedback ?? []} />
            </WidgetState>
          </GlassCard>
        </Flex>
      </Container>
    </PageWrapper>
  )
}
