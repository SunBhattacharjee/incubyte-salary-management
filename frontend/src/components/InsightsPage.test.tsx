import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { insights, mockApi } from '../test/fixtures'
import { InsightsPage } from './InsightsPage'

describe('InsightsPage', () => {
  it('shows per-country stats in local currency', async () => {
    mockApi(() => [200, { data: insights }])
    render(<InsightsPage />)

    const countryTable = (await screen.findByRole('heading', { name: 'Pay by country' })).closest('article')!
    const [, india, japan] = within(countryTable).getAllByRole('row')

    expect(within(india).getAllByRole('cell').map((cell) => cell.textContent)).toEqual([
      'IndiaINR', '2', '₹1,000,000', '₹1,500,000', '₹1,500,000', '₹2,000,000',
    ])
    expect(within(japan).getAllByText('¥7,000,000')).toHaveLength(4)
  })

  it('switches the job title breakdown between countries', async () => {
    const user = userEvent.setup()
    mockApi(() => [200, { data: insights }])
    render(<InsightsPage />)

    const picker = await screen.findByLabelText('Country for job title breakdown')
    expect(screen.getByText('Average salary per title in India, highest first.')).toBeInTheDocument()

    await user.selectOptions(picker, 'Japan')

    expect(screen.getByText('Average salary per title in Japan, highest first.')).toBeInTheDocument()
  })

  it('ranks titles by pay index', async () => {
    mockApi(() => [200, { data: insights }])
    render(<InsightsPage />)

    expect(await screen.findByText('1.33×')).toBeInTheDocument()
    expect(screen.getByText('2 people across 2 countries')).toBeInTheDocument()
  })

  it('explains what to do when there is no data', async () => {
    mockApi(() => [200, { data: { ...insights, summary: { headcount: 0, countries: 0, job_titles: 0 } } }])
    render(<InsightsPage />)

    expect(await screen.findByText(/run the seed/)).toBeInTheDocument()
  })
})
