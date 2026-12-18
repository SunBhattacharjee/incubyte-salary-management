import { formatDate, formatEmploymentType, formatMoney } from '../lib/format'
import type { Employee, SortColumn, SortDirection } from '../types'

interface EmployeeTableProps {
  employees: Employee[]
  sort: SortColumn
  direction: SortDirection
  onSort: (column: SortColumn) => void
  onEdit: (employee: Employee) => void
  onDelete: (employee: Employee) => void
}

const COLUMNS: { key: SortColumn; label: string; numeric?: boolean }[] = [
  { key: 'full_name', label: 'Name' },
  { key: 'job_title', label: 'Job title' },
  { key: 'country', label: 'Country' },
  { key: 'salary', label: 'Salary', numeric: true },
  { key: 'hired_on', label: 'Hired' },
]

export function EmployeeTable({ employees, sort, direction, onSort, onEdit, onDelete }: EmployeeTableProps) {
  return (
    <div className="table-wrap">
      <table className="table">
        <thead>
          <tr>
            {COLUMNS.map((column) => {
              const active = sort === column.key
              return (
                <th
                  key={column.key}
                  className={column.numeric ? 'num' : undefined}
                  aria-sort={active ? (direction === 'asc' ? 'ascending' : 'descending') : 'none'}
                >
                  <button type="button" className="sort-button" onClick={() => onSort(column.key)}>
                    {column.label}
                    <span aria-hidden="true" className="sort-button__icon">
                      {active ? (direction === 'asc' ? '▲' : '▼') : '↕'}
                    </span>
                  </button>
                </th>
              )
            })}
            <th>Type</th>
            <th>
              <span className="visually-hidden">Actions</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {employees.map((employee) => (
            <tr key={employee.id}>
              <td>
                <div className="cell-primary">{employee.full_name}</div>
                <div className="cell-secondary">{employee.email}</div>
              </td>
              <td>
                <div className="cell-primary">{employee.job_title}</div>
                {employee.department && <div className="cell-secondary">{employee.department}</div>}
              </td>
              <td>{employee.country}</td>
              <td className="num">
                <span className="cell-primary">{formatMoney(employee.salary, employee.currency)}</span>
                <div className="cell-secondary">{employee.currency}</div>
              </td>
              <td className="nowrap">{formatDate(employee.hired_on)}</td>
              <td>
                <span className={`badge badge--${employee.employment_type}`}>
                  {formatEmploymentType(employee.employment_type)}
                </span>
              </td>
              <td className="actions">
                <button
                  type="button"
                  className="button button--small button--ghost"
                  onClick={() => onEdit(employee)}
                  aria-label={`Edit ${employee.full_name}`}
                >
                  Edit
                </button>
                <button
                  type="button"
                  className="button button--small button--danger-ghost"
                  onClick={() => onDelete(employee)}
                  aria-label={`Delete ${employee.full_name}`}
                >
                  Delete
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
