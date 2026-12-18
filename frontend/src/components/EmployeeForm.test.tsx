import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { ApiError } from '../api/client'
import { buildEmployee, lookups } from '../test/fixtures'
import { EmployeeForm } from './EmployeeForm'

function renderForm(props: Partial<Parameters<typeof EmployeeForm>[0]> = {}) {
  const onSubmit = vi.fn().mockResolvedValue(undefined)
  render(<EmployeeForm lookups={lookups} onSubmit={onSubmit} onCancel={vi.fn()} {...props} />)
  return { onSubmit: (props.onSubmit as typeof onSubmit) ?? onSubmit }
}

describe('EmployeeForm', () => {
  it('submits the entered values, without a currency', async () => {
    const user = userEvent.setup()
    const { onSubmit } = renderForm()

    await user.type(screen.getByLabelText('Full name'), 'Ana Souza')
    await user.type(screen.getByLabelText('Work email'), 'ana@example.com')
    await user.type(screen.getByLabelText('Job title'), 'Data Analyst')
    await user.selectOptions(screen.getByLabelText('Country'), 'Japan')
    await user.type(screen.getByLabelText(/Annual salary/), '7000000')
    await user.click(screen.getByRole('button', { name: 'Add employee' }))

    expect(onSubmit).toHaveBeenCalledWith(
      expect.objectContaining({ full_name: 'Ana Souza', country: 'Japan', salary: '7000000', employment_type: 'full_time' }),
    )
    expect(onSubmit.mock.calls[0][0]).not.toHaveProperty('currency')
  })

  it("labels the salary with the selected country's currency", async () => {
    const user = userEvent.setup()
    renderForm()

    await user.selectOptions(screen.getByLabelText('Country'), 'United States')

    expect(screen.getByLabelText('Annual salary (USD)')).toBeInTheDocument()
  })

  it('pre-fills the form when editing', () => {
    renderForm({ employee: buildEmployee() })

    expect(screen.getByLabelText('Full name')).toHaveValue('Priya Sharma')
    expect(screen.getByLabelText('Annual salary (INR)')).toHaveValue(1_800_000)
    expect(screen.getByRole('button', { name: 'Save changes' })).toBeInTheDocument()
  })

  it('shows server validation errors next to their fields and clears them on edit', async () => {
    const user = userEvent.setup()
    const onSubmit = vi.fn().mockRejectedValue(new ApiError(422, 'invalid', { email: ['has already been taken'] }))
    renderForm({ employee: buildEmployee(), onSubmit })

    await user.click(screen.getByRole('button', { name: 'Save changes' }))

    const email = screen.getByLabelText('Work email')
    expect(await screen.findByText('has already been taken')).toBeInTheDocument()
    expect(email).toHaveAttribute('aria-invalid', 'true')

    await user.type(email, 'x')
    expect(screen.queryByText('has already been taken')).not.toBeInTheDocument()
  })

  it('shows a general error when the request fails for another reason', async () => {
    const user = userEvent.setup()
    renderForm({ employee: buildEmployee(), onSubmit: vi.fn().mockRejectedValue(new Error('Network down')) })

    await user.click(screen.getByRole('button', { name: 'Save changes' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('Network down')
  })
})
