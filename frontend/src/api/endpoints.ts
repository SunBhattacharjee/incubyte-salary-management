import type { Employee, EmployeeInput, EmployeeListParams, Insights, Lookups, PageMeta } from '../types'
import { request, toQuery } from './client'

export function listEmployees(params: EmployeeListParams, signal?: AbortSignal) {
  return request<{ data: Employee[]; meta: PageMeta }>(`/api/v1/employees${toQuery({ ...params })}`, { signal })
}

export function createEmployee(input: EmployeeInput) {
  return request<{ data: Employee }>('/api/v1/employees', {
    method: 'POST',
    body: JSON.stringify({ employee: input }),
  })
}

export function updateEmployee(id: number, input: EmployeeInput) {
  return request<{ data: Employee }>(`/api/v1/employees/${id}`, {
    method: 'PATCH',
    body: JSON.stringify({ employee: input }),
  })
}

export function deleteEmployee(id: number) {
  return request<void>(`/api/v1/employees/${id}`, { method: 'DELETE' })
}

export function getLookups(signal?: AbortSignal) {
  return request<{ data: Lookups }>('/api/v1/lookups', { signal })
}

export function getInsights(signal?: AbortSignal) {
  return request<{ data: Insights }>('/api/v1/insights', { signal })
}
