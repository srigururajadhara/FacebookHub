import api from './api'
import type {
  AnalyticsFilters,
  DashboardOverview,
  DashboardSentiment,
  DashboardSentimentKey,
  DashboardSentimentSlice,
  DashboardTrendPoint,
  Form,
  Paginated,
  TrendInterval,
} from '../types'

const SENTIMENT_KEYS: DashboardSentimentKey[] = ['positive', 'neutral', 'negative', 'unanalyzed']

function buildParams(filters: AnalyticsFilters): Record<string, string | number> {
  const params: Record<string, string | number> = {}
  if (filters.form_id !== undefined) params.form_id = filters.form_id
  if (filters.date_from) params.date_from = filters.date_from
  if (filters.date_to) params.date_to = filters.date_to
  return params
}

function toSlice(value: unknown): DashboardSentimentSlice {
  if (typeof value === 'number') return { count: value, percentage: 0 }
  if (typeof value === 'object' && value !== null) {
    const v = value as { count?: unknown; percentage?: unknown }
    return {
      count: typeof v.count === 'number' ? v.count : 0,
      percentage: typeof v.percentage === 'number' ? v.percentage : 0,
    }
  }
  return { count: 0, percentage: 0 }
}

function normalizeSentiment(raw: unknown): DashboardSentiment {
  const source = (typeof raw === 'object' && raw !== null ? raw : {}) as Record<string, unknown>
  const result = {} as DashboardSentiment
  for (const key of SENTIMENT_KEYS) result[key] = toSlice(source[key])
  const total = SENTIMENT_KEYS.reduce((sum, key) => sum + result[key].count, 0)
  if (total > 0) {
    for (const key of SENTIMENT_KEYS) {
      if (result[key].percentage === 0 && result[key].count > 0) {
        result[key].percentage = Math.round((result[key].count / total) * 1000) / 10
      }
    }
  }
  return result
}

export async function getOverview(filters: AnalyticsFilters): Promise<DashboardOverview> {
  const { data } = await api.get<DashboardOverview>('/analytics/overview', { params: buildParams(filters) })
  return { ...data, sentiment: normalizeSentiment(data.sentiment), recent_feedback: data.recent_feedback ?? [] }
}

export async function getTrends(filters: AnalyticsFilters, interval: TrendInterval): Promise<DashboardTrendPoint[]> {
  const { data } = await api.get<DashboardTrendPoint[]>('/analytics/trends', {
    params: { ...buildParams(filters), interval },
  })
  return data
}

export async function getFormOptions(): Promise<Pick<Form, 'id' | 'title'>[]> {
  const { data } = await api.get<Pick<Form, 'id' | 'title'>[] | Paginated<Pick<Form, 'id' | 'title'>>>('/forms')
  return Array.isArray(data) ? data : data.items
}
