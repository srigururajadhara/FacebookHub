import { Box, Button, Flex, Heading } from '@chakra-ui/react'
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import type { DashboardTrendPoint, TrendInterval } from '../../types'

interface ResponsesLineChartProps {
  points: DashboardTrendPoint[]
}

export function ResponsesLineChart({ points }: ResponsesLineChartProps) {
  return (
    <Box h="64" role="img" aria-label={`Line chart of responses over time, ${points.length} data points`}>
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={points} margin={{ top: 8, right: 16, bottom: 0, left: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#a0aec0" />
          <XAxis dataKey="date" tick={{ fontSize: 12 }} />
          <YAxis allowDecimals={false} tick={{ fontSize: 12 }} width={32} />
          <Tooltip />
          <Line type="monotone" dataKey="count" name="Responses" stroke="#2b6cb0" strokeWidth={2} dot={{ r: 5, fill: '#2b6cb0' }} activeDot={{ r: 7 }} />
        </LineChart>
      </ResponsiveContainer>
    </Box>
  )
}

interface IntervalToggleProps {
  value: TrendInterval
  onChange: (value: TrendInterval) => void
}

export function IntervalToggle({ value, onChange }: IntervalToggleProps) {
  return (
    <Flex gap="1" role="group" aria-label="Chart interval">
      {(['day', 'week'] as const).map((opt) => (
        <Button
          key={opt}
          size="xs"
          variant={value === opt ? 'solid' : 'outline'}
          aria-pressed={value === opt}
          onClick={() => onChange(opt)}
        >
          {opt === 'day' ? 'Day' : 'Week'}
        </Button>
      ))}
    </Flex>
  )
}

export function ChartHeading({ children }: { children: string }) {
  return (
    <Heading as="h2" size="md">
      {children}
    </Heading>
  )
}
