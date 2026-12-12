import type { QuestionInput } from '../../types'

export function newQuestion(order: number): QuestionInput {
  return { type: 'rating', text: '', required: true, options: null, order }
}
