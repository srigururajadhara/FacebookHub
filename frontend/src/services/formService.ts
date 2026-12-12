import api from './api'
import type { Form, FormInput, Paginated, Question, QrFormat, QuestionInput } from '../types'

interface WireQuestion extends Omit<Question, 'order'> {
  position?: number
  order?: number
}

interface WireForm extends Omit<Form, 'questions'> {
  questions?: WireQuestion[]
}

interface WireQuestionInput extends Omit<QuestionInput, 'order'> {
  position: number
}

interface WireFormInput extends Omit<FormInput, 'questions'> {
  questions: WireQuestionInput[]
}

function fromWire(form: WireForm): Form {
  return {
    ...form,
    questions: (form.questions ?? [])
      .map((q, i) => ({ ...q, order: q.position ?? q.order ?? i }))
      .sort((a, b) => a.order - b.order),
  }
}

function toWire(input: FormInput): WireFormInput {
  return {
    ...input,
    questions: input.questions.map((q, i) => ({
      ...(q.id !== undefined ? { id: q.id } : {}),
      type: q.type,
      text: q.text,
      required: q.required,
      options: q.options,
      position: i,
    })),
  }
}

export async function listForms(): Promise<Form[]> {
  const res = await api.get<WireForm[] | Paginated<WireForm>>('/forms')
  const items = Array.isArray(res.data) ? res.data : res.data.items
  return items.map(fromWire)
}

export async function getForm(id: number): Promise<Form> {
  const res = await api.get<WireForm>(`/forms/${id}`)
  return fromWire(res.data)
}

export async function createForm(input: FormInput): Promise<Form> {
  const res = await api.post<WireForm>('/forms', toWire(input))
  return fromWire(res.data)
}

export async function updateForm(id: number, input: FormInput): Promise<Form> {
  const res = await api.put<WireForm>(`/forms/${id}`, toWire(input))
  return fromWire(res.data)
}

export async function deleteForm(id: number): Promise<void> {
  await api.delete(`/forms/${id}`)
}

export async function fetchFormQr(id: number, format: QrFormat = 'png'): Promise<Blob> {
  const res = await api.get<Blob>(`/forms/${id}/qr`, {
    params: { format, base_url: window.location.origin },
    responseType: 'blob',
  })
  return res.data
}

export function formToInput(form: Form): FormInput {
  return {
    title: form.title,
    description: form.description,
    status: form.status,
    questions: form.questions.map((q) => ({
      id: q.id,
      type: q.type,
      text: q.text,
      required: q.required,
      options: q.options,
      order: q.order,
    })),
  }
}

export function publicFormUrl(slug: string): string {
  return `${window.location.origin}/f/${slug}`
}

export function errorMessage(err: unknown, fallback: string): string {
  if (typeof err === 'object' && err !== null && 'response' in err) {
    const data = (err as { response?: { data?: { detail?: unknown } } }).response?.data
    if (typeof data?.detail === 'string') return data.detail
  }
  return fallback
}
