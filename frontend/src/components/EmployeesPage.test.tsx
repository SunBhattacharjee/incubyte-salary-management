import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { buildEmployee, lookups, mockApi } from '../test/fixtures'
import { EmployeesPage } from './EmployeesPage'

const employees = [
  buildEmployee(),
  buildEmployee({ id: 2, full_name: 'Kenji Tanaka', email: 'kenji@example.com', country: 'Japan', currency: 'JPY', salary: 7_000_000 }),
]

function listResponse(rows = employees, total = rows.length) {
  return { data: rows, meta: { page: 1, per_page: 25, total_count: total, total_pages: 1 } }
}

describe('EmployeesPage', () => {
  it('lists employees with salaries in their own currency', async () => {
    mockApi(() => [200, listResponse()])
    render(<EmployeesPage lookups={lookups} onDataChanged={vi.fn()} />)

    const row = (await screen.findByText('Kenji Tanaka')).closest('tr')!
    expect(within(row).getByText('¥7,000,000')).toBeInTheDocument()
    expect(screen.getByText('₹1,800,000')).toBeInTheDocument()
    expect(screen.getByText('1–2 of 2')).toBeInTheDocument()
  })

  it('sends search, filter and sort parameters to the API', async () => {
    const user = userEvent.setup()
    const fetchMock = mockApi(() => [200, listResponse()])
    render(<EmployeesPage lookups={lookups} onDataChanged={vi.fn()} />)
    await screen.findByText('Kenji Tanaka')

    await user.type(screen.getByLabelText('Search by name'), 'kenji')
    await user.selectOptions(screen.getByLabelText('Filter by country'), 'Japan')
    await user.click(screen.getByRole('button', { name: /Salary/ }))

    await waitFor(() => {
      const url = new URL(String(fetchMock.mock.calls.at(-1)![0]), 'http://localhost')
      expect(Object.fromEntries(url.searchParams)).toMatchObject({
        q: 'kenji',
        country: 'Japan',
        sort: 'salary',
        direction: 'asc',
        page: '1',
      })
    })
  })

  it('shows an empty state when nothing matches', async () => {
    const user = userEvent.setup()
    mockApi((_method, url) => [200, url.searchParams.get('q') ? listResponse([]) : listResponse()])
    render(<EmployeesPage lookups={lookups} onDataChanged={vi.fn()} />)
    await screen.findByText('Kenji Tanaka')

    await user.type(screen.getByLabelText('Search by name'), 'nobody')

    expect(await screen.findByText('No employees match these filters.')).toBeInTheDocument()
  })

  it('deletes an employee after confirmation and refreshes', async () => {
    const user = userEvent.setup()
    const onDataChanged = vi.fn()
    const fetchMock = mockApi((method) => (method === 'DELETE' ? [204, null] : [200, listResponse()]))
    render(<EmployeesPage lookups={lookups} onDataChanged={onDataChanged} />)

    await user.click(await screen.findByRole('button', { name: 'Delete Kenji Tanaka' }))
    const dialog = screen.getByRole('dialog', { name: 'Delete employee' })
    await user.click(within(dialog).getByRole('button', { name: 'Delete' }))

    expect(await screen.findByText('Deleted Kenji Tanaka.')).toBeInTheDocument()
    expect(fetchMock).toHaveBeenCalledWith('/api/v1/employees/2', expect.objectContaining({ method: 'DELETE' }))
    expect(onDataChanged).toHaveBeenCalled()
  })

  it('shows an error with a retry when the list fails to load', async () => {
    mockApi(() => [500, { error: 'Internal Server Error' }])
    render(<EmployeesPage lookups={lookups} onDataChanged={vi.fn()} />)

    expect(await screen.findByRole('alert')).toHaveTextContent('Could not load employees')
    expect(screen.getByRole('button', { name: 'Retry' })).toBeInTheDocument()
  })
})
