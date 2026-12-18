import { useCallback, useState } from 'react'
import { createEmployee, deleteEmployee, listEmployees, updateEmployee } from '../api/endpoints'
import { useDebouncedValue } from '../hooks/useDebouncedValue'
import { useFetch } from '../hooks/useFetch'
import { formatEmploymentType } from '../lib/format'
import type { Employee, EmployeeInput, EmployeeListParams, Lookups, SortColumn } from '../types'
import { EmployeeForm } from './EmployeeForm'
import { EmployeeTable } from './EmployeeTable'
import { Modal } from './Modal'
import { Pagination } from './Pagination'

interface EmployeesPageProps {
  lookups: Lookups
  onDataChanged: () => void
}

type Filters = Pick<EmployeeListParams, 'country' | 'job_title' | 'department' | 'employment_type'>
const NO_FILTERS: Filters = { country: '', job_title: '', department: '', employment_type: '' }
const PER_PAGE = 25

type Editing = { mode: 'create' } | { mode: 'edit'; employee: Employee } | undefined

export function EmployeesPage({ lookups, onDataChanged }: EmployeesPageProps) {
  const [search, setSearch] = useState('')
  const [filters, setFilters] = useState<Filters>(NO_FILTERS)
  const [sort, setSort] = useState<{ sort: SortColumn; direction: 'asc' | 'desc' }>({ sort: 'full_name', direction: 'asc' })
  const [page, setPage] = useState(1)
  const [editing, setEditing] = useState<Editing>()
  const [deleting, setDeleting] = useState<Employee>()
  const [notice, setNotice] = useState<string>()

  const q = useDebouncedValue(search.trim(), 250)
  const params: EmployeeListParams = { q, ...filters, ...sort, page, per_page: PER_PAGE }
  const { data, error, loading, reload } = useFetch(
    (signal) => listEmployees(params, signal),
    JSON.stringify(params),
  )

  const updateFilter = (key: keyof Filters, value: string) => {
    setFilters((current) => ({ ...current, [key]: value }))
    setPage(1)
  }

  const toggleSort = (column: SortColumn) => {
    setSort((current) => ({
      sort: column,
      direction: current.sort === column && current.direction === 'asc' ? 'desc' : 'asc',
    }))
    setPage(1)
  }

  const hasFilters = search !== '' || Object.values(filters).some(Boolean)
  const clearFilters = () => {
    setSearch('')
    setFilters(NO_FILTERS)
    setPage(1)
  }

  const afterChange = useCallback(
    (message: string) => {
      setNotice(message)
      reload()
      onDataChanged()
    },
    [reload, onDataChanged],
  )

  async function handleSave(input: EmployeeInput) {
    if (editing?.mode === 'edit') {
      const { data: saved } = await updateEmployee(editing.employee.id, input)
      afterChange(`Saved changes to ${saved.full_name}.`)
    } else {
      const { data: saved } = await createEmployee(input)
      afterChange(`Added ${saved.full_name}.`)
    }
    setEditing(undefined)
  }

  async function handleDelete(employee: Employee) {
    try {
      await deleteEmployee(employee.id)
      // Step back a page if we just removed the last row on it.
      if (data && data.data.length === 1 && page > 1) setPage(page - 1)
      afterChange(`Deleted ${employee.full_name}.`)
    } catch (err) {
      setNotice(err instanceof Error ? `Could not delete: ${err.message}` : 'Could not delete employee.')
    } finally {
      setDeleting(undefined)
    }
  }

  const closeEditor = useCallback(() => setEditing(undefined), [])
  const closeDelete = useCallback(() => setDeleting(undefined), [])

  return (
    <section aria-labelledby="employees-heading">
      <div className="page-header">
        <div>
          <h1 id="employees-heading">Employees</h1>
          <p className="page-header__sub">Search, filter and maintain salary records.</p>
        </div>
        <button type="button" className="button button--primary" onClick={() => setEditing({ mode: 'create' })}>
          Add employee
        </button>
      </div>

      {notice && (
        <div className="alert alert--info" role="status">
          <span>{notice}</span>
          <button type="button" className="icon-button" aria-label="Dismiss" onClick={() => setNotice(undefined)}>
            ×
          </button>
        </div>
      )}

      <div className="toolbar" role="search">
        <input
          type="search"
          className="toolbar__search"
          placeholder="Search by name…"
          aria-label="Search by name"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value)
            setPage(1)
          }}
        />
        <select aria-label="Filter by country" value={filters.country} onChange={(e) => updateFilter('country', e.target.value)}>
          <option value="">All countries</option>
          {lookups.countries.map((country) => (
            <option key={country.name} value={country.name}>
              {country.name}
            </option>
          ))}
        </select>
        <select aria-label="Filter by job title" value={filters.job_title} onChange={(e) => updateFilter('job_title', e.target.value)}>
          <option value="">All job titles</option>
          {lookups.job_titles.map((title) => (
            <option key={title} value={title}>
              {title}
            </option>
          ))}
        </select>
        <select aria-label="Filter by department" value={filters.department} onChange={(e) => updateFilter('department', e.target.value)}>
          <option value="">All departments</option>
          {lookups.departments.map((department) => (
            <option key={department} value={department}>
              {department}
            </option>
          ))}
        </select>
        <select
          aria-label="Filter by employment type"
          value={filters.employment_type}
          onChange={(e) => updateFilter('employment_type', e.target.value)}
        >
          <option value="">All types</option>
          {lookups.employment_types.map((type) => (
            <option key={type} value={type}>
              {formatEmploymentType(type)}
            </option>
          ))}
        </select>
        {hasFilters && (
          <button type="button" className="button button--ghost" onClick={clearFilters}>
            Clear
          </button>
        )}
      </div>

      {error ? (
        <div className="alert alert--error" role="alert">
          Could not load employees: {error.message}{' '}
          <button type="button" className="button button--small" onClick={reload}>
            Retry
          </button>
        </div>
      ) : (
        <div className={`panel${loading ? ' is-loading' : ''}`} aria-busy={loading}>
          {data && data.data.length > 0 ? (
            <>
              <EmployeeTable
                employees={data.data}
                sort={sort.sort}
                direction={sort.direction}
                onSort={toggleSort}
                onEdit={(employee) => setEditing({ mode: 'edit', employee })}
                onDelete={setDeleting}
              />
              <Pagination meta={data.meta} onPageChange={setPage} />
            </>
          ) : data ? (
            <p className="empty">{hasFilters ? 'No employees match these filters.' : 'No employees yet.'}</p>
          ) : (
            <p className="empty">Loading employees…</p>
          )}
        </div>
      )}

      {editing && (
        <Modal title={editing.mode === 'edit' ? `Edit ${editing.employee.full_name}` : 'Add employee'} onClose={closeEditor}>
          <EmployeeForm
            employee={editing.mode === 'edit' ? editing.employee : undefined}
            lookups={lookups}
            onSubmit={handleSave}
            onCancel={closeEditor}
          />
        </Modal>
      )}

      {deleting && (
        <Modal title="Delete employee" onClose={closeDelete}>
          <p>
            Delete <strong>{deleting.full_name}</strong> ({deleting.job_title}, {deleting.country})? This cannot be undone.
          </p>
          <footer className="form__actions">
            <button type="button" className="button button--ghost" onClick={closeDelete}>
              Cancel
            </button>
            <button type="button" className="button button--danger" onClick={() => handleDelete(deleting)}>
              Delete
            </button>
          </footer>
        </Modal>
      )}
    </section>
  )
}
