import { fireEvent, screen } from '@testing-library/react'
import DashboardPage from '../pages/DashboardPage'
import * as analyticsService from '../services/analyticsService'
import { renderWithProviders } from '../test/utils'
import type { DashboardOverview } from '../types'

vi.mock('../services/analyticsService', () => ({
  getOverview: vi.fn(),
  getTrends: vi.fn(),
  getFormOptions: vi.fn(),
}))

class ResizeObserverStub {
  observe() {}
  unobserve() {}
  disconnect() {}
}
vi.stubGlobal('ResizeObserver', ResizeObserverStub)

const slice = (count: number, percentage: number) => ({ count, percentage })
const overview: DashboardOverview = {
  total_responses: 8,
  average_rating: 4.25,
  sentiment: {
    positive: slice(5, 62.5),
    neutral: slice(1, 12.5),
    negative: slice(1, 12.5),
    unanalyzed: slice(1, 12.5),
  },
  recent_feedback: [
    {
      id: 1,
      form_id: 1,
      form_title: 'Cafe feedback',
      overall_rating: 5,
      summary_or_text_snippet: 'Loved the coffee',
      sentiment_label: 'positive',
      submitted_at: '2024-05-01T12:00:00Z',
    },
    {
      id: 2,
      form_id: 1,
      form_title: 'Cafe feedback',
      overall_rating: null,
      summary_or_text_snippet: null,
      sentiment_label: null,
      submitted_at: '2024-05-02T12:00:00Z',
    },
  ],
}

beforeEach(() => {
  vi.clearAllMocks()
  vi.mocked(analyticsService.getFormOptions).mockResolvedValue([{ id: 1, title: 'Cafe feedback' }])
  vi.mocked(analyticsService.getTrends).mockResolvedValue([
    { date: '2024-05-01', count: 3 },
    { date: '2024-05-02', count: 5 },
  ])
})

const mount = () => renderWithProviders(<DashboardPage />, { route: '/dashboard', path: '/dashboard', withAuth: false })

describe('DashboardPage', () => {
  it('renders stat cards, sentiment breakdown and recent feedback', async () => {
    vi.mocked(analyticsService.getOverview).mockResolvedValue(overview)
    mount()
    expect(await screen.findByText('Total responses')).toBeInTheDocument()
    expect(await screen.findByText('8')).toBeInTheDocument()
    expect(screen.getByText('4.3')).toBeInTheDocument() // toFixed(1) of 4.25
    expect(screen.getByText('out of 5')).toBeInTheDocument()
    expect(screen.getByText('62.5% (5)')).toBeInTheDocument()
    expect(screen.getByText('Loved the coffee')).toBeInTheDocument()
    expect(screen.getByText('No comment left.')).toBeInTheDocument()
    expect(screen.getByText('Pending')).toBeInTheDocument()
    expect(screen.getByText('positive')).toBeInTheDocument()
  })

  it('shows empty states when there is no data', async () => {
    vi.mocked(analyticsService.getOverview).mockResolvedValue({
      total_responses: 0,
      average_rating: null,
      sentiment: {
        positive: slice(0, 0),
        neutral: slice(0, 0),
        negative: slice(0, 0),
        unanalyzed: slice(0, 0),
      },
      recent_feedback: [],
    })
    vi.mocked(analyticsService.getTrends).mockResolvedValue([])
    mount()
    expect(await screen.findByText('N/A')).toBeInTheDocument()
    expect(screen.getByText('No ratings yet')).toBeInTheDocument()
    expect(screen.getByText('No responses match these filters.')).toBeInTheDocument()
    expect(screen.getByText('No responses in this period.')).toBeInTheDocument()
    expect(screen.getByText('No feedback yet.')).toBeInTheDocument()
  })

  it('shows an error state and retries', async () => {
    vi.mocked(analyticsService.getOverview).mockRejectedValueOnce(new Error('down'))
    vi.mocked(analyticsService.getOverview).mockResolvedValue(overview)
    mount()
    expect((await screen.findAllByText('Could not load data.')).length).toBeGreaterThan(0)
    expect(screen.getAllByText('Unavailable')).toHaveLength(2)
    fireEvent.click(screen.getAllByRole('button', { name: 'Retry' })[0])
    expect(await screen.findByText('Loved the coffee')).toBeInTheDocument()
    expect(analyticsService.getOverview).toHaveBeenCalledTimes(2)
  })
})
