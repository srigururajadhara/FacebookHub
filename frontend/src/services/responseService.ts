import axios from 'axios'
import api from './api'
import type {
  Paginated,
  PublicForm,
  PublicSubmission,
  ResponseFilters,
  ResponseRecord,
  SentimentLabel,
} from '../types'

const publicClient = axios.create({
  baseURL: `${import.meta.env.VITE_API_URL ?? ''}/api/v1`,
})

export async function getPublicForm(slug: string): Promise<PublicForm> {
  const res = await publicClient.get<PublicForm>(`/public/forms/${encodeURIComponent(slug)}`)
  const questions = res.data.questions.map((q, i) => ({
    ...q,
    order: (q as { position?: number }).position ?? q.order ?? i,
  }))
  return { ...res.data, questions }
}

export async function submitPublicResponse(slug: string, body: PublicSubmission): Promise<void> {
  await publicClient.post(`/public/forms/${encodeURIComponent(slug)}/responses`, body)
}

export async function listResponses(
  formId: number,
  filters: ResponseFilters,
): Promise<Paginated<ResponseRecord>> {
  const res = await api.get<Paginated<ResponseRecord>>(`/forms/${formId}/responses`, {
    params: filters,
  })
  return res.data
}

export async function getResponse(id: number): Promise<ResponseRecord> {
  const res = await api.get<ResponseRecord>(`/responses/${id}`)
  return res.data
}

export async function deleteResponse(id: number): Promise<void> {
  await api.delete(`/responses/${id}`)
}

export function sentimentLabelOf(r: ResponseRecord): SentimentLabel | null {
  if (!r.sentiment) return null
  return typeof r.sentiment === 'string' ? r.sentiment : r.sentiment.label
}

export function errorMessage(err: unknown, fallback: string): string {
  if (axios.isAxiosError(err)) {
    const detail: unknown = err.response?.data?.detail
    if (typeof detail === 'string') return detail
    if (err.response?.status === 404) return 'Not found.'
  }
  return fallback
}
