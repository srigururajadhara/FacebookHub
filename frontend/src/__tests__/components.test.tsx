import { useState } from 'react'
import { ChakraProvider, defaultSystem } from '@chakra-ui/react'
import { fireEvent, render, screen } from '@testing-library/react'
import { SentimentBadge } from '../components/responses/SentimentBadge'
import { QuestionField } from '../components/responses/QuestionField'
import { StarRatingInput, StarsDisplay } from '../components/responses/StarRatingInput'
import type { Question } from '../types'

const wrap = (ui: React.ReactElement) => render(<ChakraProvider value={defaultSystem}>{ui}</ChakraProvider>)

const q = (over: Partial<Question>): Question =>
  ({ id: 1, form_id: 1, text: 'Question text', type: 'text', options: null, required: false, order: 0, ...over }) as Question

describe('SentimentBadge', () => {
  it.each(['positive', 'neutral', 'negative'] as const)('renders %s', (label) => {
    wrap(<SentimentBadge label={label} />)
    expect(screen.getByText(label)).toBeInTheDocument()
  })
  it('shows Pending when there is no label', () => {
    wrap(<SentimentBadge label={null} />)
    expect(screen.getByText('Pending')).toBeInTheDocument()
    wrap(<SentimentBadge label={undefined} />)
    expect(screen.getAllByText('Pending')).toHaveLength(2)
  })
})

describe('StarRatingInput', () => {
  it('renders five radios and reflects value', () => {
    wrap(<StarRatingInput label="Rate" value={3} onChange={() => {}} />)
    const radios = screen.getAllByRole('radio')
    expect(radios).toHaveLength(5)
    expect(radios[2]).toHaveAttribute('aria-checked', 'true')
    expect(radios[0]).toHaveAttribute('aria-checked', 'false')
    expect(screen.getByRole('radiogroup', { name: 'Rate' })).toBeInTheDocument()
  })
  it('calls onChange with the clicked star, and 0 when re-clicking the selected one', () => {
    const onChange = vi.fn()
    wrap(<StarRatingInput label="Rate" value={4} onChange={onChange} />)
    fireEvent.click(screen.getByLabelText('2 stars'))
    expect(onChange).toHaveBeenLastCalledWith(2)
    fireEvent.click(screen.getByLabelText('4 stars'))
    expect(onChange).toHaveBeenLastCalledWith(0)
    fireEvent.click(screen.getByLabelText('1 star'))
    expect(onChange).toHaveBeenLastCalledWith(1)
  })
  it('StarsDisplay shows a dash for null and an accessible label otherwise', () => {
    wrap(<StarsDisplay value={null} />)
    expect(screen.getByText('-')).toBeInTheDocument()
    wrap(<StarsDisplay value={4} />)
    expect(screen.getByLabelText('4 out of 5')).toBeInTheDocument()
  })
})

describe('QuestionField', () => {
  it('text question: typing calls onChange', () => {
    const onChange = vi.fn()
    wrap(<QuestionField question={q({ type: 'text' })} value="" error={null} onChange={onChange} />)
    fireEvent.change(screen.getByPlaceholderText('Type your answer'), { target: { value: 'hello' } })
    expect(onChange).toHaveBeenCalledWith('hello')
  })
  it('rating question maps stars to string values', () => {
    const onChange = vi.fn()
    wrap(<QuestionField question={q({ type: 'rating' })} value="" error={null} onChange={onChange} />)
    fireEvent.click(screen.getByLabelText('5 stars'))
    expect(onChange).toHaveBeenCalledWith('5')
  })
  it('multiple choice renders options and selects', () => {
    const onChange = vi.fn()
    wrap(
      <QuestionField
        question={q({ type: 'multiple_choice', options: ['Red', 'Blue'] })}
        value="Blue"
        error={null}
        onChange={onChange}
      />,
    )
    expect(screen.getByRole('radio', { name: 'Blue' })).toHaveAttribute('aria-checked', 'true')
    fireEvent.click(screen.getByRole('radio', { name: 'Red' }))
    expect(onChange).toHaveBeenCalledWith('Red')
  })
  it('yes/no renders both choices', () => {
    const onChange = vi.fn()
    wrap(<QuestionField question={q({ type: 'yes_no' })} value="" error={null} onChange={onChange} />)
    fireEvent.click(screen.getByRole('radio', { name: 'No' }))
    expect(onChange).toHaveBeenCalledWith('No')
    expect(screen.getByRole('radio', { name: 'Yes' })).toBeInTheDocument()
  })
  it('shows the error text', () => {
    wrap(<QuestionField question={q({ required: true })} value="" error="This question is required." onChange={() => {}} />)
    expect(screen.getByText('This question is required.')).toBeInTheDocument()
  })
  it('works as a controlled component', () => {
    function Harness() {
      const [v, setV] = useState('')
      return <QuestionField question={q({ type: 'yes_no' })} value={v} error={null} onChange={setV} />
    }
    wrap(<Harness />)
    fireEvent.click(screen.getByRole('radio', { name: 'Yes' }))
    expect(screen.getByRole('radio', { name: 'Yes' })).toHaveAttribute('aria-checked', 'true')
  })
})
