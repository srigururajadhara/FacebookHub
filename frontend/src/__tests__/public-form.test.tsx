import { fireEvent, screen, waitFor } from '@testing-library/react'
import PublicFormPage from '../pages/PublicFormPage'
import * as responseService from '../services/responseService'
import { renderWithProviders } from '../test/utils'
import type { PublicForm } from '../types'

vi.mock('../services/responseService', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../services/responseService')>()
  return { ...actual, getPublicForm: vi.fn(), submitPublicResponse: vi.fn() }
})

const form = {
  id: 1,
  title: 'Cafe feedback',
  description: 'Tell us more',
  slug: 'cafe',
  questions: [
    { id: 10, text: 'How was it?', type: 'rating', options: null, required: true, order: 0 },
    { id: 11, text: 'Any comments?', type: 'text', options: null, required: false, order: 1 },
    { id: 12, text: 'Favourite drink?', type: 'text', options: null, required: true, order: 2 },
  ],
} as unknown as PublicForm

const thanks = [{ path: '/f/:slug/thanks', element: <div>THANK YOU</div> }]
const mount = () =>
  renderWithProviders(<PublicFormPage />, { route: '/f/cafe', path: '/f/:slug', withAuth: false, extraRoutes: thanks })

beforeEach(() => {
  vi.clearAllMocks()
  vi.mocked(responseService.getPublicForm).mockResolvedValue(form)
})

describe('PublicFormPage', () => {
  it('renders the form definition', async () => {
    mount()
    expect(await screen.findByText('Cafe feedback')).toBeInTheDocument()
    expect(screen.getByText('Tell us more')).toBeInTheDocument()
    expect(screen.getByText('How was it?')).toBeInTheDocument()
    expect(responseService.getPublicForm).toHaveBeenCalledWith('cafe')
  })

  it('shows an error when the form is unavailable', async () => {
    vi.mocked(responseService.getPublicForm).mockRejectedValue(new Error('404'))
    mount()
    expect(await screen.findByText('This form is unavailable.')).toBeInTheDocument()
  })

  it('blocks submit and flags every unanswered required question', async () => {
    mount()
    await screen.findByText('Cafe feedback')
    fireEvent.click(screen.getByRole('button', { name: 'Submit feedback' }))
    await waitFor(() => expect(screen.getAllByText('This question is required.')).toHaveLength(2))
    expect(responseService.submitPublicResponse).not.toHaveBeenCalled()
  })

  it('treats whitespace-only text as unanswered', async () => {
    mount()
    await screen.findByText('Cafe feedback')
    fireEvent.click(screen.getByLabelText('4 stars'))
    fireEvent.change(screen.getAllByPlaceholderText('Type your answer')[1], { target: { value: '   ' } })
    fireEvent.click(screen.getByRole('button', { name: 'Submit feedback' }))
    expect(await screen.findByText('This question is required.')).toBeInTheDocument()
    expect(responseService.submitPublicResponse).not.toHaveBeenCalled()
  })

  it('submits answers and navigates to the thank-you page', async () => {
    vi.mocked(responseService.submitPublicResponse).mockResolvedValue()
    mount()
    await screen.findByText('Cafe feedback')
    fireEvent.click(screen.getByLabelText('4 stars'))
    fireEvent.change(screen.getAllByPlaceholderText('Type your answer')[1], { target: { value: 'Flat white' } })
    fireEvent.click(screen.getByRole('button', { name: 'Submit feedback' }))
    expect(await screen.findByText('THANK YOU')).toBeInTheDocument()
    expect(responseService.submitPublicResponse).toHaveBeenCalledWith('cafe', {
      overall_rating: 4,
      respondent_name: undefined,
      respondent_email: undefined,
      answers: [
        { question_id: 10, value: '4' },
        { question_id: 12, value: 'Flat white' },
      ],
    })
  })

  it('shows the server error and stays on the page when submit fails', async () => {
    vi.mocked(responseService.submitPublicResponse).mockRejectedValue(new Error('boom'))
    mount()
    await screen.findByText('Cafe feedback')
    fireEvent.click(screen.getByLabelText('5 stars'))
    fireEvent.change(screen.getAllByPlaceholderText('Type your answer')[1], { target: { value: 'Tea' } })
    fireEvent.click(screen.getByRole('button', { name: 'Submit feedback' }))
    expect(await screen.findByText('Could not submit your feedback. Please try again.')).toBeInTheDocument()
    expect(screen.queryByText('THANK YOU')).not.toBeInTheDocument()
  })
})
