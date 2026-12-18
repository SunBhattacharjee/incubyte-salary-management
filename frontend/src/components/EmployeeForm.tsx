import { useState, type FormEvent } from 'react'
import { ApiError } from '../api/client'
import { formatEmploymentType } from '../lib/format'
import type { Employee, EmployeeInput, FieldErrors, Lookups } from '../types'

interface EmployeeFormProps {
  employee?: Employee
  lookups: Lookups
  onSubmit: (input: EmployeeInput) => Promise<unknown>
  onCancel: () => void
}

const today = () => new Date().toISOString().slice(0, 10)

function initialValues(employee?: Employee): EmployeeInput {
  return {
    full_name: employee?.full_name ?? '',
    email: employee?.email ?? '',
    job_title: employee?.job_title ?? '',
    department: employee?.department ?? '',
    country: employee?.country ?? '',
    salary: employee ? String(employee.salary) : '',
    employment_type: employee?.employment_type ?? 'full_time',
    hired_on: employee?.hired_on ?? today(),
  }
}

export function EmployeeForm({ employee, lookups, onSubmit, onCancel }: EmployeeFormProps) {
  const [values, setValues] = useState<EmployeeInput>(() => initialValues(employee))
  const [errors, setErrors] = useState<FieldErrors>({})
  const [formError, setFormError] = useState<string>()
  const [submitting, setSubmitting] = useState(false)

  const currency = lookups.countries.find((c) => c.name === values.country)?.currency

  const set = <K extends keyof EmployeeInput>(field: K, value: EmployeeInput[K]) => {
    setValues((current) => ({ ...current, [field]: value }))
    // An edited field's server error is stale; drop it (currency errors follow the country).
    setErrors((current) => {
      const stale = field === 'country' ? [field, 'currency'] : [field]
      return Object.fromEntries(Object.entries(current).filter(([key]) => !stale.includes(key)))
    })
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setSubmitting(true)
    setErrors({})
    setFormError(undefined)
    try {
      await onSubmit(values)
    } catch (err) {
      if (err instanceof ApiError && Object.keys(err.fieldErrors).length > 0) {
        setErrors(err.fieldErrors)
      } else {
        setFormError(err instanceof Error ? err.message : 'Something went wrong')
      }
      setSubmitting(false)
    }
  }

  const fieldProps = (name: keyof EmployeeInput) => ({
    id: `employee-${name}`,
    name,
    'aria-invalid': errors[name] ? true : undefined,
    'aria-describedby': errors[name] ? `employee-${name}-error` : undefined,
  })

  const fieldError = (name: string) =>
    errors[name] ? (
      <p className="field__error" id={`employee-${name}-error`}>
        {errors[name].join(', ')}
      </p>
    ) : null

  return (
    <form className="form" onSubmit={handleSubmit} noValidate>
      {formError && (
        <p className="alert alert--error" role="alert">
          {formError}
        </p>
      )}

      <div className="form__grid">
        <div className="field field--wide">
          <label htmlFor="employee-full_name">Full name</label>
          <input
            {...fieldProps('full_name')}
            value={values.full_name}
            onChange={(e) => set('full_name', e.target.value)}
            required
          />
          {fieldError('full_name')}
        </div>

        <div className="field field--wide">
          <label htmlFor="employee-email">Work email</label>
          <input
            {...fieldProps('email')}
            type="email"
            value={values.email}
            onChange={(e) => set('email', e.target.value)}
            required
          />
          {fieldError('email')}
        </div>

        <div className="field">
          <label htmlFor="employee-job_title">Job title</label>
          <input
            {...fieldProps('job_title')}
            list="job-title-options"
            value={values.job_title}
            onChange={(e) => set('job_title', e.target.value)}
            required
          />
          <datalist id="job-title-options">
            {lookups.job_titles.map((title) => (
              <option key={title} value={title} />
            ))}
          </datalist>
          {fieldError('job_title')}
        </div>

        <div className="field">
          <label htmlFor="employee-department">Department</label>
          <input
            {...fieldProps('department')}
            list="department-options"
            value={values.department}
            onChange={(e) => set('department', e.target.value)}
          />
          <datalist id="department-options">
            {lookups.departments.map((department) => (
              <option key={department} value={department} />
            ))}
          </datalist>
          {fieldError('department')}
        </div>

        <div className="field">
          <label htmlFor="employee-country">Country</label>
          <select
            {...fieldProps('country')}
            value={values.country}
            onChange={(e) => set('country', e.target.value)}
            required
          >
            <option value="">Select a country</option>
            {lookups.countries.map((country) => (
              <option key={country.name} value={country.name}>
                {country.name} ({country.currency})
              </option>
            ))}
          </select>
          {fieldError('country')}
        </div>

        <div className="field">
          <label htmlFor="employee-salary">Annual salary{currency ? ` (${currency})` : ''}</label>
          <input
            {...fieldProps('salary')}
            type="number"
            inputMode="decimal"
            min="0"
            step="any"
            value={values.salary}
            onChange={(e) => set('salary', e.target.value)}
            required
          />
          <p className="field__hint">In the country's local currency.</p>
          {fieldError('salary')}
          {fieldError('currency')}
        </div>

        <div className="field">
          <label htmlFor="employee-employment_type">Employment type</label>
          <select
            {...fieldProps('employment_type')}
            value={values.employment_type}
            onChange={(e) => set('employment_type', e.target.value as EmployeeInput['employment_type'])}
          >
            {lookups.employment_types.map((type) => (
              <option key={type} value={type}>
                {formatEmploymentType(type)}
              </option>
            ))}
          </select>
          {fieldError('employment_type')}
        </div>

        <div className="field">
          <label htmlFor="employee-hired_on">Hire date</label>
          <input
            {...fieldProps('hired_on')}
            type="date"
            max={today()}
            value={values.hired_on}
            onChange={(e) => set('hired_on', e.target.value)}
            required
          />
          {fieldError('hired_on')}
        </div>
      </div>

      <footer className="form__actions">
        <button type="button" className="button button--ghost" onClick={onCancel}>
          Cancel
        </button>
        <button type="submit" className="button button--primary" disabled={submitting}>
          {submitting ? 'Saving…' : employee ? 'Save changes' : 'Add employee'}
        </button>
      </footer>
    </form>
  )
}
