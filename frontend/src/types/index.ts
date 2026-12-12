export type QuestionType = 'rating' | 'text' | 'multiple_choice' | 'yes_no'
export type FormStatus = 'draft' | 'active' | 'closed'
export type SentimentLabel = 'positive' | 'neutral' | 'negative'

export interface User {
  id: number
  email: string
  full_name: string | null
  avatar_url: string | null
  created_at: string
}

export interface TokenPair {
  access_token: string
  refresh_token: string
  token_type: string
}

export interface Question {
  id: number
  form_id: number
  type: QuestionType
  text: string
  required: boolean
  options: string[] | null
  order: number
}

export type QuestionInput = Omit<Question, 'id' | 'form_id'> & { id?: number }

export interface Form {
  id: number
  user_id: number
  title: string
  description: string | null
  slug: string
  status: FormStatus
  questions: Question[]
  /** Set by the list endpoint, which returns a count instead of the questions. */
  question_count?: number
  created_at: string
  updated_at: string
}

export interface FormInput {
  title: string
  description: string | null
  status: FormStatus
  questions: QuestionInput[]
}

export interface SentimentResult {
  id: number
  response_id: number
  label: SentimentLabel
  score: number
  summary: string
  created_at: string
}

export interface Answer {
  id: number
  response_id: number
  question_id: number
  value: string
}

export interface Response {
  id: number
  form_id: number
  rating: number | null
  answers: Answer[]
  sentiment: SentimentResult | null
  created_at: string
}

export interface AnswerInput {
  question_id: number
  value: string
}

export interface ResponseSubmission {
  answers: AnswerInput[]
}

export interface Paginated<T> {
  items: T[]
  total: number
  page: number
  page_size: number
}

export interface AnalyticsFilters {
  form_id?: number
  date_from?: string
  date_to?: string
}

export interface SentimentCounts {
  positive: number
  neutral: number
  negative: number
}

export interface RecentFeedback {
  response_id: number
  form_id: number
  excerpt: string
  rating: number | null
  sentiment: SentimentLabel | null
  created_at: string
}

export interface AnalyticsOverview {
  total_responses: number
  average_rating: number | null
  sentiment: SentimentCounts
  recent: RecentFeedback[]
}

export interface TrendPoint {
  date: string
  count: number
}

export interface AnalyticsTrends {
  group_by: 'day' | 'week'
  points: TrendPoint[]
}

export interface PublicForm {
  id: number
  title: string
  description: string | null
  slug: string
  questions: Question[]
}

export interface PublicSubmission {
  overall_rating?: number
  respondent_name?: string
  respondent_email?: string
  answers: AnswerInput[]
}

export interface ResponseRecord {
  id: number
  form_id: number
  overall_rating: number | null
  respondent_name: string | null
  respondent_email: string | null
  answers: Answer[]
  sentiment: SentimentResult | SentimentLabel | null
  submitted_at: string
}

export interface ResponseFilters {
  date_from?: string
  date_to?: string
  rating?: number
  sentiment?: SentimentLabel
  page?: number
  page_size?: number
}

export type QrFormat = 'png' | 'svg'

// ---- Dashboard (analytics) types ----
export type DashboardSentimentKey = 'positive' | 'neutral' | 'negative' | 'unanalyzed'

export interface DashboardSentimentSlice {
  count: number
  percentage: number
}

export type DashboardSentiment = Record<DashboardSentimentKey, DashboardSentimentSlice>

export interface DashboardRecentItem {
  id: number
  form_id: number
  form_title: string
  overall_rating: number | null
  summary_or_text_snippet: string | null
  sentiment_label: SentimentLabel | null
  submitted_at: string
}

export interface DashboardOverview {
  total_responses: number
  average_rating: number | null
  sentiment: DashboardSentiment
  recent_feedback: DashboardRecentItem[]
}

export type TrendInterval = 'day' | 'week'

export interface DashboardTrendPoint {
  date: string
  count: number
}
