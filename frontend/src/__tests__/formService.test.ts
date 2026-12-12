import { describe, expect, it, vi } from 'vitest'
import api from '../services/api'
import { listForms } from '../services/formService'

vi.mock('../services/api', () => ({ default: { get: vi.fn() } }))

describe('listForms', () => {
  it('handles list items that have question_count and no questions array', async () => {
    vi.mocked(api.get).mockResolvedValueOnce({
      data: [
        {
          id: 1,
          title: 'Cafe',
          description: null,
          slug: 'abc',
          status: 'active',
          created_at: '2026-12-12T00:00:00Z',
          updated_at: '2026-12-12T00:00:00Z',
          question_count: 2,
          response_count: 3,
        },
      ],
    })
    const forms = await listForms()
    expect(forms).toHaveLength(1)
    expect(forms[0].questions).toEqual([])
    expect(forms[0].question_count).toBe(2)
  })
})
